import { describe, expect, it } from '@jest/globals';
import { z } from 'zod';
import { BaseObject } from '../src/beans';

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
