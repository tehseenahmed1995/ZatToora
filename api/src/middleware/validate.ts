import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import { badRequest } from '../utils/errors';

interface ValidationSpec {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Zod validation at the trust boundary (Laravel analogue: FormRequest).
 * Every route declares exactly what it accepts; unknown fields are rejected
 * because all schemas are strictObject.
 */
export function validate(spec: ValidationSpec): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const fields: Record<string, string> = {};
    const parsed: Request['validated'] = {};

    const run = (name: 'body' | 'query' | 'params', schema?: ZodTypeAny, source?: unknown) => {
      if (!schema) return;
      const result = schema.safeParse(source ?? {});
      if (result.success) {
        parsed[name] = result.data as Record<string, unknown>;
        return;
      }
      for (const issue of result.error.issues) {
        const path = issue.path.length ? issue.path.join('.') : name;
        const key = path === 'unrecognized_key' ? `${name}` : `${name}.${path}`;
        if (!fields[key]) fields[key] = issue.message;
      }
    };

    run('body', spec.body, req.body);
    run('query', spec.query, req.query);
    run('params', spec.params, req.params);

    if (Object.keys(fields).length > 0) {
      return next(badRequest('One or more fields are invalid', fields));
    }
    req.validated = parsed;
    next();
  };
}
