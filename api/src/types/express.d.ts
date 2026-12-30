export {};

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; role: 'owner' | 'accountant'; businessId: string };
      /** Populated by the validate() middleware for routes that declare schemas. */
      validated: {
        body?: Record<string, unknown>;
        query?: Record<string, unknown>;
        params?: Record<string, unknown>;
      };
    }
  }
}
