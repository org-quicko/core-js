import { z } from 'zod';

/**
 * Accepts the keys of `BaseObject`. Every key is optional.
 *
 * Extend it for an object that extends `BaseObject`:
 * `BaseObject.extend({ name: z.string() })`.
 */
export const BaseObject = z.object({
    id: z.string().optional(),
    description: z.string().optional(),
    created_at: z.number().optional(),
    updated_at: z.number().optional(),
});

/**
 * A `BaseObject` as plain JSON.
 */
export type BaseObject = z.infer<typeof BaseObject>;
