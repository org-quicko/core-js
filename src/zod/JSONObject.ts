import { z } from 'zod';

/**
 * A value that JSON can hold, like `JSONValue` but limited to plain JSON.
 */
export type JSONValue = string | number | boolean | null | JSONArray | JSONObject;

/**
 * A JSON object as plain JSON, like `JSONObject`.
 */
export type JSONObject = { [key: string]: JSONValue };

/**
 * A JSON array as plain JSON, like `JSONArray`.
 */
export type JSONArray = JSONValue[];

/**
 * Accepts any JSON value.
 */
export const JSONValue: z.ZodType<JSONValue> = z.lazy(() => z.union([z.string(), z.number(), z.boolean(), z.null(), JSONArray, JSONObject]));

/**
 * Accepts any JSON object.
 */
export const JSONObject: z.ZodType<JSONObject> = z.lazy(() => z.record(z.string(), JSONValue));

/**
 * Accepts any JSON array.
 */
export const JSONArray: z.ZodType<JSONArray> = z.lazy(() => z.array(JSONValue));
