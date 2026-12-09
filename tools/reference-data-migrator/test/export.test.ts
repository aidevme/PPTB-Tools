import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
    associationFetch,
    buildDataPackage,
    countFetch,
    fieldFromRow,
    filterContent,
    formatDateTime,
    nextPagingCookie,
    pageFetch,
    serializeData,
} from '../src/core';
import type { SchemaEntity, SchemaField } from '../src/types';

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

const account: SchemaEntity = {
    name: 'account',
    displayName: 'Account',
    objectTypeCode: 1,
    primaryIdField: 'accountid',
    primaryNameField: 'name',
    disablePlugins: false,
    fields: [field('accountid', 'guid', { primaryKey: true }), field('name', 'string')],
    relationships: [],
    filter: null,
};

describe('export FetchXML', () => {
    it('keeps a filter’s conditions and link-entities but not its own columns or order', () => {
        const filter =
            '<fetch><entity name="account"><attribute name="name" /><all-attributes /><order attribute="name" />' +
            '<filter><condition attribute="statecode" operator="eq" value="0" /></filter>' +
            '<link-entity name="contact" from="contactid" to="primarycontactid"><attribute name="fullname" /></link-entity></entity></fetch>';
        expect(filterContent(filter)).toBe(
            '<filter><condition attribute="statecode" operator="eq" value="0" /></filter>' +
                '<link-entity name="contact" from="contactid" to="primarycontactid"><attribute name="fullname" /></link-entity>',
        );
        expect(filterContent(null)).toBe('');
    });

    it('builds the count and page queries', () => {
        expect(countFetch(account)).toBe(
            '<fetch aggregate="true"><entity name="account"><attribute name="accountid" aggregate="count" alias="recordcount" /></entity></fetch>',
        );
        const page = pageFetch(account, ['name', 'accountid'], 2, '<cookie page="1"><accountid last="{X}" /></cookie>');
        expect(page).toContain('<fetch count="5000" page="2" paging-cookie="&lt;cookie page=&quot;1&quot;&gt;');
        expect(page).toContain('<attribute name="accountid" /><attribute name="name" /><order attribute="accountid" />');
    });

    it('decodes the paging cookie annotation', () => {
        const inner = '<cookie page="1"><accountid last="{A}" first="{B}" /></cookie>';
        const annotation = `<cookie pagenumber="2" pagingcookie="${encodeURIComponent(encodeURIComponent(inner))}" istracking="False" />`;
        expect(nextPagingCookie(annotation)).toBe(inner);
        expect(nextPagingCookie(undefined)).toBeNull();
    });

    it('reads associations for a set of source ids', () => {
        expect(associationFetch('teammembership', 'teamid', 'systemuserid', ['a', 'b'])).toContain(
            '<condition attribute="teamid" operator="in"><value>a</value><value>b</value></condition>',
        );
    });
});

describe('data.xml', () => {
    it('formats values as the CMT does', () => {
        expect(formatDateTime('2024-01-31T09:30:00Z')).toBe('2024-01-31T09:30:00.0000000Z');
        expect(fieldFromRow({ donotemail: false }, field('donotemail', 'bool'))).toEqual({ name: 'donotemail', value: 'False' });
        expect(fieldFromRow({ new_tags: '1,3' }, field('new_tags', 'optionsetvaluecollection'))?.value).toBe('[1][3]');
        expect(
            fieldFromRow(
                {
                    _primarycontactid_value: 'c1',
                    '_primarycontactid_value@Microsoft.Dynamics.CRM.lookuplogicalname': 'contact',
                    '_primarycontactid_value@OData.Community.Display.V1.FormattedValue': 'Ann & Bob',
                },
                field('primarycontactid', 'entityreference', { lookupType: 'contact' }),
            ),
        ).toEqual({ name: 'primarycontactid', value: 'c1', lookupEntity: 'contact', lookupEntityName: 'Ann & Bob' });
        expect(fieldFromRow({ name: null }, field('name', 'string'))).toBeNull();
        expect(fieldFromRow({ to: 'x' }, field('to', 'partylist'))).toBeNull();
    });

    it('writes records and associations, and packages them', () => {
        const xml = serializeData(
            [
                {
                    name: 'account',
                    displayName: 'Account',
                    records: [{ id: 'a1', fields: [{ name: 'name', value: 'A & B' }, { name: 'primarycontactid', value: 'c1', lookupEntity: 'contact' }] }],
                    associations: [{ relationshipName: 'account_contact', sourceId: 'a1', targetEntity: 'contact', targetIdField: 'contactid', targetIds: ['c1', 'c2'] }],
                },
            ],
            new Date('2024-01-31T09:30:00Z'),
        );
        expect(xml).toContain('timestamp="2024-01-31T09:30:00.000Z"');
        expect(xml).toContain('<record id="a1">\r\n        <field name="name" value="A &amp; B" />');
        expect(xml).toContain('<field name="primarycontactid" value="c1" lookupentity="contact" />');
        expect(xml).toContain('m2mrelationshipname="account_contact">\r\n        <targetids>\r\n          <targetid>c1</targetid>');

        const files = unzipSync(buildDataPackage(xml, '<entities />'));
        expect(Object.keys(files).sort()).toEqual(['[Content_Types].xml', 'data.xml', 'data_schema.xml']);
        expect(strFromU8(files['data.xml'])).toBe(xml);
    });
});
