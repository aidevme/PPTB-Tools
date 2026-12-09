import { describe, expect, it } from 'vitest';
import {
    addEntities,
    checkFetchXml,
    createSchemaEntity,
    hasPublisherPrefix,
    mapAttributeType,
    parseSchema,
    removeEntity,
    SchemaParseError,
    serializeSchema,
    setCompareFields,
    setEntityFields,
    stripXmlComments,
    tableCountsBySolution,
    VISIBLE_SOLUTIONS_FETCH,
    tablesFromSource,
    toColumns,
    toSchemaRelationship,
    toTableInfo,
    updateEntity,
    validateSchema,
} from '../src/core';
import type { MigrationSchema } from '../src/types';

const label = (text: string) => ({ UserLocalizedLabel: { Label: text } });

const accountAttributes = [
    { LogicalName: 'accountid', DisplayName: label('Account'), AttributeType: 'Uniqueidentifier', IsPrimaryId: true, IsValidForCreate: true, IsValidForUpdate: false },
    { LogicalName: 'name', DisplayName: label('Account Name'), AttributeType: 'String', IsPrimaryName: true, IsValidForCreate: true, IsValidForUpdate: true },
    { LogicalName: 'primarycontactid', DisplayName: label('Primary Contact'), AttributeType: 'Lookup', Targets: ['contact'], IsValidForCreate: true, IsValidForUpdate: true },
    { LogicalName: 'primarycontactidname', AttributeType: 'String', AttributeOf: 'primarycontactid' },
    { LogicalName: 'ownerid', DisplayName: label('Owner'), AttributeType: 'Owner', Targets: ['systemuser', 'team'], IsValidForCreate: true, IsValidForUpdate: true },
    { LogicalName: 'entityimage', AttributeType: 'Virtual', AttributeTypeName: { Value: 'ImageType' }, IsValidForCreate: true, IsValidForUpdate: true },
    { LogicalName: 'createdon', AttributeType: 'DateTime', IsValidForCreate: false, IsValidForUpdate: false },
    { LogicalName: 'new_tags', DisplayName: label('Tags'), AttributeType: 'Virtual', AttributeTypeName: { Value: 'MultiSelectPicklistType' }, IsCustomAttribute: true, IsValidForCreate: true, IsValidForUpdate: true },
];

const account = toTableInfo({
    LogicalName: 'account',
    DisplayName: label('Account'),
    MetadataId: 'ABC',
    ObjectTypeCode: 1,
    PrimaryIdAttribute: 'accountid',
    PrimaryNameAttribute: 'name',
})!;

describe('metadata mapping', () => {
    it('maps the attribute types the CMT supports', () => {
        expect(mapAttributeType({ AttributeType: 'Money', IsValidForCreate: true }).schemaType).toBe('money');
        expect(mapAttributeType({ AttributeType: 'Double', IsValidForCreate: true }).schemaType).toBe('float');
        expect(mapAttributeType({ AttributeType: 'Customer', IsValidForCreate: true }).schemaType).toBe('entityreference');
    });

    it('matches a publisher by its customization prefix', () => {
        expect(hasPublisherPrefix('contoso_project', 'contoso')).toBe(true);
        expect(hasPublisherPrefix('Contoso_Project', 'contoso')).toBe(true);
        expect(hasPublisherPrefix('contosoproject', 'contoso')).toBe(false);
        expect(hasPublisherPrefix('account', '')).toBe(false);
    });

    it('lists the tables of the chosen solutions or publishers, and none until one is chosen', () => {
        const contact = { ...account, logicalName: 'contact', metadataId: 'c1' };
        const project = { ...account, logicalName: 'contoso_project', metadataId: 'p1' };
        const all = [account, contact, project];
        expect(tablesFromSource(all, 'solution', [], ['contoso'])).toEqual([]);
        expect(tablesFromSource(all, 'solution', [new Set(['abc']), new Set(['p1'])], []).map((t) => t.logicalName)).toEqual([
            'account',
            'contoso_project',
        ]);
        expect(tablesFromSource(all, 'publisher', [new Set(['abc'])], [])).toEqual([]);
        expect(tablesFromSource(all, 'publisher', [], ['contoso', 'fabrikam']).map((t) => t.logicalName)).toEqual(['contoso_project']);
    });

    it('lists only visible solutions', () => {
        expect(VISIBLE_SOLUTIONS_FETCH).toContain('<entity name="solution">');
        expect(VISIBLE_SOLUTIONS_FETCH).toContain('<condition attribute="isvisible" operator="eq" value="1" />');
    });

    it('reads the table count of each solution', () => {
        const counts = tableCountsBySolution([
            { solutionid: 'ABC', tablecount: 3 },
            { solutionid: 'def', tablecount: '2' },
            { solutionid: 'none', tablecount: 0 },
            { tablecount: 5 },
        ]);
        expect([...counts]).toEqual([
            ['abc', 3],
            ['def', 2],
        ]);
    });

    it('explains why a column is left out', () => {
        const columns = toColumns(accountAttributes);
        const byName = new Map(columns.map((c) => [c.logicalName, c]));
        expect(columns[0].logicalName).toBe('accountid');
        expect(byName.get('entityimage')?.unsupportedReason).toMatch(/Image/);
        expect(byName.get('primarycontactidname')?.schemaType).toBeNull();
        expect(byName.get('createdon')?.unsupportedReason).toMatch(/Read-only/);
        expect(byName.get('new_tags')?.schemaType).toBe('optionsetvaluecollection');
        expect(byName.get('primarycontactid')?.lookupTargets).toEqual(['contact']);
    });
});

describe('schema building', () => {
    const columns = toColumns(accountAttributes);

    it('adds every supported column, like Add Entity', () => {
        const entity = createSchemaEntity(account, columns);
        expect(entity.fields.map((f) => f.name).sort()).toEqual(['accountid', 'name', 'new_tags', 'ownerid', 'primarycontactid']);
        expect(entity.fields.find((f) => f.name === 'ownerid')?.lookupType).toBe('systemuser|team');
    });

    it('keeps the primary key and compare settings when columns change', () => {
        let entity = setCompareFields(createSchemaEntity(account, columns), new Set(['name']));
        entity = setEntityFields(entity, columns, new Set(['name']));
        expect(entity.fields.map((f) => f.name)).toEqual(['accountid', 'name']);
        expect(entity.fields.find((f) => f.name === 'name')?.updateCompare).toBe(true);
    });

    it('removes relationships that point to a removed table', () => {
        const contact = { ...createSchemaEntity({ ...account, logicalName: 'contact', displayName: 'Contact', primaryIdField: 'contactid' }, []) };
        let schema: MigrationSchema = addEntities({ entities: [] }, [createSchemaEntity(account, columns), contact]);
        const relationship = toSchemaRelationship(
            { schemaName: 'account_contact', entity1: 'account', entity2: 'contact', intersectEntity: 'accountcontact' },
            'account',
            'contactid',
        );
        schema = updateEntity(schema, 'account', (e) => ({ ...e, relationships: [relationship] }));
        expect(relationship.m2mTargetEntity).toBe('contact');
        schema = removeEntity(schema, 'contact');
        expect(schema.entities).toHaveLength(1);
        expect(schema.entities[0].relationships).toEqual([]);
    });
});

describe('data_schema.xml', () => {
    it('round-trips a schema', () => {
        const entity = {
            ...setCompareFields(createSchemaEntity(account, toColumns(accountAttributes)), new Set(['name'])),
            disablePlugins: true,
            filter: '<fetch><entity name="account"><filter><condition attribute="name" operator="like" value="A&B%" /></filter></entity></fetch>',
            relationships: [
                { name: 'account_contact', isReflexive: false, relatedEntityName: 'accountcontact', m2mTargetEntity: 'contact', m2mTargetEntityPrimaryKey: 'contactid' },
            ],
        };
        const schema: MigrationSchema = { entities: [entity] };
        const xml = serializeSchema(schema);
        expect(xml).toContain('<entity name="account" displayname="Account" etc="1" primaryidfield="accountid" primarynamefield="name" disableplugins="true">');
        expect(xml).toContain('updateCompare="true" displayname="Account Name" name="name" type="string"');
        expect(xml).toContain('&lt;fetch&gt;');
        expect(parseSchema(xml)).toEqual(schema);
    });

    it('reads a hand-written file in any attribute order', () => {
        const schema = parseSchema(`﻿<?xml version="1.0"?>
<!-- comment -->
<entities>
  <entity displayname="Contact" name="contact" primaryidfield="contactid">
    <fields>
      <field type="guid" name="contactid" primaryKey="true" displayname="Contact" />
      <field name="parentcustomerid" type="entityreference" lookupType="account|contact" />
    </fields>
    <relationships/>
  </entity>
</entities>`);
        expect(schema.entities[0].name).toBe('contact');
        expect(schema.entities[0].objectTypeCode).toBeNull();
        expect(schema.entities[0].fields[1]).toMatchObject({ name: 'parentcustomerid', displayName: 'parentcustomerid', lookupType: 'account|contact' });
    });

    it('rejects a file without <entities>', () => {
        expect(() => parseSchema('<root />')).toThrow(SchemaParseError);
    });
});

describe('validation', () => {
    it('reports an empty schema', () => {
        expect(validateSchema({ entities: [] })).toEqual([{ severity: 'error', table: null, message: 'Add at least one table.' }]);
    });

    it('warns about missing lookup targets but not system tables', () => {
        const issues = validateSchema({ entities: [createSchemaEntity(account, toColumns(accountAttributes))] });
        const missing = issues.find((i) => i.addTables);
        expect(missing?.addTables).toEqual(['contact']);
        expect(missing?.removeField).toBe('primarycontactid');
        expect(issues.some((i) => i.message.includes('no compare columns'))).toBe(true);
        expect(issues.some((i) => i.message.includes('systemuser'))).toBe(false);
    });

    it('checks FetchXML filters', () => {
        expect(checkFetchXml('<fetch><entity name="account"></entity></fetch>', 'account')).toBeNull();
        expect(checkFetchXml('<entity name="account" />', 'account')).toMatch(/<fetch>/);
        expect(checkFetchXml('<fetch><entity name="contact"></entity></fetch>', 'account')).toMatch(/contact/);
        expect(checkFetchXml('<fetch><entity name="account"><filter></entity></fetch>', 'account')).toMatch(/match/);
    });
});

describe('stripXmlComments', () => {
    it('removes the byte order mark and every comment', () => {
        expect(stripXmlComments('﻿<a><!-- one --><b/><!--\ntwo\n--></a>')).toBe('<a><b/></a>');
    });

    it('removes in one pass, so text that forms a comment once another is removed stays', () => {
        expect(stripXmlComments('<!<!-- x -->-- y -->')).toBe('<!-- y -->');
    });

    it('drops an unterminated comment to the end', () => {
        expect(stripXmlComments('<a/><!-- open')).toBe('<a/>');
    });
});
