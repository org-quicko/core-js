import { describe, expect, it } from '@jest/globals';
import { z } from 'zod';
import { JSONObject as CoreJSONObject } from '../src/types';
import { BaseObject, JSONArray, JSONObject, JSONValue } from '../src/zod';

describe('JSONValue', () => {
    it('accepts nested JSON and keeps it the same', () => {
        const value = { name: 'report', tags: ['a', 1, true, null], nested: { deep: [{ x: 1 }] } };

        expect(JSONValue.parse(value)).toEqual(value);
    });

    it('rejects values that JSON cannot hold, also when they are nested', () => {
        expect(JSONValue.safeParse({ nested: { when: new Date() } }).success).toBe(false);
        expect(JSONValue.safeParse([[undefined]]).success).toBe(false);
    });

    it('rejects numbers that JSON cannot hold', () => {
        expect(JSONValue.safeParse(Number.NaN).success).toBe(false);
        expect(JSONValue.safeParse(Number.POSITIVE_INFINITY).success).toBe(false);
    });

    it('accepts the output of JSONObject.toJSON, so both forms hold the same data', () => {
        const object = new CoreJSONObject({ amount: 10, items: [{ key: 'value' }] });

        expect(JSONObject.parse(object.toJSON())).toEqual({ amount: 10, items: [{ key: 'value' }] });
    });
});

describe('JSONObject and JSONArray', () => {
    it('accept only their own kind of value', () => {
        expect(JSONObject.safeParse({ a: 1 }).success).toBe(true);
        expect(JSONObject.safeParse([1]).success).toBe(false);
        expect(JSONArray.safeParse([1, { a: 1 }]).success).toBe(true);
        expect(JSONArray.safeParse({ a: 1 }).success).toBe(false);
    });
});

describe('BaseObject', () => {
    it('keeps the BaseObject keys when an extended schema parses an object', () => {
        const schema = BaseObject.extend({ name: z.string() });
        const value = { id: 'id_1', description: 'text', created_at: 1, updated_at: 2, name: 'payment' };

        expect(schema.parse(value)).toEqual(value);
    });

    it('rejects a key of the wrong type', () => {
        expect(BaseObject.safeParse({ created_at: '2024-01-01' }).success).toBe(false);
    });
});
