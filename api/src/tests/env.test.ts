import { describe, expect, it } from 'vitest';
import { parseEnv } from '../config/env';

describe('environment validation', () => {
  it('rejects a missing or too-short JWT_SECRET with a field error', () => {
    expect(() =>
      parseEnv({ PORT: '4000', NODE_ENV: 'development', MONGODB_URI: 'mongodb://x/y' }),
    ).toThrowError(/JWT_SECRET/);
  });

  it('rejects a missing MONGODB_URI', () => {
    expect(() => parseEnv({ JWT_SECRET: 'x'.repeat(48), NODE_ENV: 'development' })).toThrowError(/MONGODB_URI/);
  });

  it('accepts a valid environment and applies defaults', () => {
    const env = parseEnv({
      MONGODB_URI: 'mongodb://localhost/test',
      JWT_SECRET: 'y'.repeat(48),
    });
    expect(env.PORT).toBe(4000);
    expect(env.NODE_ENV).toBe('development');
  });
});
