import dotenv from 'dotenv';
import { z } from 'zod';

/**
 * Twelve-factor configuration: every environment variable is parsed and
 * validated with Zod at boot. The process fails fast with a clear message
 * instead of limping along with undefined secrets (Laravel analogue:
 * config validation in a service provider's boot hook).
 *
 * `env` is a lazy proxy so importing modules never crashes a test runner:
 * validation happens on first property ACCESS, which keeps the fail-fast
 * behaviour for the real server while unit tests can import pure utils.
 */
const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  CLIENT_ORIGIN: z.string().url().optional(),
});

export type Env = z.infer<typeof envSchema>;

export class EnvValidationError extends Error {
  constructor(public readonly fields: Record<string, string>) {
    super(
      `Environment validation failed: ${Object.entries(fields)
        .map(([key, message]) => `${key} ${message}`)
        .join('; ')}`,
    );
    this.name = 'EnvValidationError';
  }
}

export function parseEnv(raw: Record<string, string | undefined>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || 'env';
      if (!fields[key]) fields[key] = issue.message;
    }
    throw new EnvValidationError(fields);
  }
  return parsed.data;
}

export function loadEnv(): Env {
  dotenv.config();
  return parseEnv(process.env);
}

let cached: Env | null = null;

function resolveEnv(): Env {
  if (!cached) cached = loadEnv();
  return cached;
}

export const env: Env = new Proxy({} as Env, {
  get(_target, prop: string) {
    return resolveEnv()[prop as keyof Env];
  },
});
