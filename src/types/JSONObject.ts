import { z } from 'zod';

/**
 * A value that JSON can hold, limited to plain JSON.
 */
export type JSONValue = string | number | boolean | null | JSONArray | JSONObject;

/**
 * A JSON object as plain JSON. A key may be `undefined`, as an optional key is: `JSON.stringify` leaves it out.
 */
export type JSONObject = { [key: string]: JSONValue | undefined };

/**
 * A JSON array as plain JSON.
 */
export type JSONArray = JSONValue[];

/**
 * Accepts any JSON value.
 */
export const JSONValue: z.ZodType<JSONValue> = z.lazy(() => z.union([z.string(), z.number(), z.boolean(), z.null(), JSONArray, JSONObject]));

/**
 * Accepts any JSON object. A key may be `undefined`.
 */
export const JSONObject: z.ZodType<JSONObject> = z.lazy(() => z.record(z.string(), JSONValue.optional()));

/**
 * Accepts any JSON array.
 */
export const JSONArray: z.ZodType<JSONArray> = z.lazy(() => z.array(JSONValue));
