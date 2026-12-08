import { describe, expect, it } from 'vitest';
import {
    buildDataPackage,
    buildRecordWrites,
    DataPackageError,
    idFetch,
    isDuplicateAssociation,
    matchFetch,
    matchFieldsOf,
    parseData,
    readDataPackage,
    recordMatchKey,
    rowMatchKey,
    runPool,
    serializeData,
    serializeSchema,
    toWebApiValue,
    userReferences,
    writeErrorMessage,
    type WriteContext,
} from '../src/core';
import type { ExportedEntity, SchemaEntity, SchemaField } from '../src/types';

const field = (name: string, type: string, extra: Partial<SchemaField> = {}): SchemaField => ({
    name,
    displayName: name,
    type,
    primaryKey: false,
    customField: false,
    updateCompare: false,
    lookupType: null,
    ...extra,
});

const contact: SchemaEntity = {
    name: 'contact',
    displayName: 'Contact',
    objectTypeCode: 2,
    primaryIdField: 'contactid',
    primaryNameField: 'fullname',
    disablePlugins: true,
    fields: [
        field('contactid', 'guid', { primaryKey: true }),
        field('fullname', 'string'),
        field('emailaddress1', 'string', { updateCompare: true }),
        field('parentcustomerid', 'entityreference', { lookupType: 'account|contact' }),
        field('ownerid', 'owner', { lookupType: 'systemuser|team' }),
        field('donotemail', 'bool'),
        field('statecode', 'state'),
        field('statuscode', 'status'),
        field('hobbies', 'optionsetvaluecollection'),
    ],
    relationships: [],
    filter: null,
};

const data: ExportedEntity[] = [
    {
        name: 'contact',
        displayName: 'Contact',
        records: [
            {
                id: 'C-1',
                fields: [
                    { name: 'fullname', value: 'Jo <Smith> & Co' },
                    { name: 'emailaddress1', value: 'Jo@Contoso.com' },
                    { name: 'parentcustomerid', value: 'a-1', lookupEntity: 'account', lookupEntityName: 'Fourth Coffee' },
                    { name: 'ownerid', value: 'u-1', lookupEntity: 'systemuser' },
                    { name: 'donotemail', value: 'True' },
                    { name: 'statecode', value: '1' },
                    { name: 'statuscode', value: '2' },
                    { name: 'hobbies', value: '[1][3]' },
                ],
            },
        ],
        associations: [{ relationshipName: 'contactleads_association', sourceId: 'C-1', targetEntity: 'lead', targetIdField: 'leadid', targetIds: ['l-1', 'l-2'] }],
    },
];

describe('reading a data package', () => {
    it('reads back what Export data writes', () => {
        const parsed = parseData(serializeData(data, new Date('2024-01-01T00:00:00Z')));
        expect(parsed).toEqual(data);
    });

    it('reads a package and rejects files that aren’t one', () => {
        const bytes = buildDataPackage(serializeData(data, new Date()), serializeSchema({ entities: [contact] }));
        const pkg = readDataPackage(bytes);
        expect(pkg.schema.entities[0].name).toBe('contact');
        expect(pkg.entities[0].records).toHaveLength(1);
        expect(() => readDataPackage(new Uint8Array([1, 2, 3]))).toThrow(DataPackageError);
    });
});

describe('Web API values', () => {
    it('converts each type', () => {
        expect(toWebApiValue('number', '42')).toBe(42);
        expect(toWebApiValue('money', '12.5')).toBe(12.5);
        expect(toWebApiValue('bool', 'True')).toBe(true);
        expect(toWebApiValue('bool', 'False')).toBe(false);
        expect(toWebApiValue('optionsetvaluecollection', '[1][3]')).toBe('1,3');
        expect(toWebApiValue('state', '1')).toBe(1);
        expect(toWebApiValue('string', 'x')).toBe('x');
    });
});

describe('matching', () => {
    it('matches on compare columns, else the primary name column', () => {
        expect(matchFieldsOf(contact).map((f) => f.name)).toEqual(['emailaddress1']);
        expect(matchFieldsOf({ ...contact, fields: contact.fields.map((f) => ({ ...f, updateCompare: false })) }).map((f) => f.name)).toEqual(['fullname']);
    });

    it('gives a file record and the same target row the same key', () => {
        const fields = matchFieldsOf(contact);
        expect(recordMatchKey(data[0].records[0], fields)).toBe(rowMatchKey({ contactid: 'x', emailaddress1: 'jo@contoso.com' }, fields));
        const lookup = [field('parentcustomerid', 'entityreference')];
        expect(recordMatchKey(data[0].records[0], lookup)).toBe(rowMatchKey({ _parentcustomerid_value: 'A-1' }, lookup));
    });

    it('builds the queries', () => {
        expect(idFetch('contact', 'contactid', ['a', 'b'])).toContain('<condition attribute="contactid" operator="in"><value>a</value><value>b</value></condition>');
        const fetch = matchFetch(contact, matchFieldsOf(contact), data[0].records);
        expect(fetch).toContain('<filter type="or"><filter type="and"><condition attribute="emailaddress1" operator="eq" value="Jo@Contoso.com" /></filter></filter>');
        expect(fetch).toContain('<attribute name="contactid" />');
    });
});

describe('request bodies', () => {
    const context = (overrides: Partial<WriteContext> = {}): WriteContext => ({
        targetColumns: new Set(contact.fields.map((f) => f.name)),
        navigationProperties: new Map([['parentcustomerid', new Map([['account', 'parentcustomerid_account']])]]),
        entitySets: new Map([
            ['account', 'accounts'],
            ['systemuser', 'systemusers'],
        ]),
        resolve: (table, id) => (table === 'systemuser' ? { id: 'me', table, deferred: false } : { id, table, deferred: table === 'account' }),
        ...overrides,
    });

    it('splits a record into its passes', () => {
        const writes = buildRecordWrites(data[0].records[0], contact, context());
        expect(writes.main).toEqual({
            fullname: 'Jo <Smith> & Co',
            emailaddress1: 'Jo@Contoso.com',
            'ownerid@odata.bind': '/systemusers(me)',
            donotemail: true,
            hobbies: '1,3',
        });
        expect(writes.lookups).toEqual({ 'parentcustomerid_account@odata.bind': '/accounts(a-1)' });
        expect(writes.state).toEqual({ statecode: 1, statuscode: 2 });
        expect(writes.unresolved).toEqual([]);
    });

    it('leaves out columns the target lacks and lookups that don’t resolve', () => {
        const writes = buildRecordWrites(
            data[0].records[0],
            contact,
            context({ targetColumns: new Set(['fullname', 'parentcustomerid']), resolve: () => null }),
        );
        expect(writes.main).toEqual({ fullname: 'Jo <Smith> & Co' });
        expect(writes.unresolved).toEqual(['parentcustomerid (account a-1)']);
    });

    it('finds the user references', () => {
        const users = userReferences([contact], new Map([['contact', data[0].records]]));
        expect([...(users.get('systemuser') ?? [])]).toEqual(['u-1']);
    });
});

describe('helpers', () => {
    it('recognizes duplicate associations and missing bypass privileges', () => {
        expect(isDuplicateAssociation(new Error('Cannot insert duplicate key.'))).toBe(true);
        expect(isDuplicateAssociation(new Error('Principal user is missing prvWrite'))).toBe(false);
        expect(writeErrorMessage(new Error('missing prvBypassCustomBusinessLogic privilege'))).toContain('turn off');
    });

    it('runs at most N at a time and stops starting new work', async () => {
        let running = 0;
        let peak = 0;
        const done: number[] = [];
        await runPool([1, 2, 3, 4, 5, 6], 2, async (n) => {
            running++;
            peak = Math.max(peak, running);
            await new Promise((r) => setTimeout(r, 5));
            done.push(n);
            running--;
        });
        expect(peak).toBe(2);
        expect(done.sort()).toEqual([1, 2, 3, 4, 5, 6]);
        const started: number[] = [];
        await runPool([1, 2, 3, 4], 1, async (n) => void started.push(n), () => started.length >= 2);
        expect(started).toEqual([1, 2]);
    });
});
