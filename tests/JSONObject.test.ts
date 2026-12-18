import { describe, expect, it } from '@jest/globals';
import { JSONArray, JSONObject, JSONValue } from '../src/types';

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

});

describe('JSONObject and JSONArray', () => {
    it('accept only their own kind of value', () => {
        expect(JSONObject.safeParse({ a: 1 }).success).toBe(true);
        expect(JSONObject.safeParse([1]).success).toBe(false);
        expect(JSONArray.safeParse([1, { a: 1 }]).success).toBe(true);
        expect(JSONArray.safeParse({ a: 1 }).success).toBe(false);
    });

    it('accept an undefined key in an object, but not an undefined item in an array', () => {
        expect(JSONObject.safeParse({ a: 1, b: undefined }).success).toBe(true);
        expect(JSONArray.safeParse([1, undefined]).success).toBe(false);
    });
});
