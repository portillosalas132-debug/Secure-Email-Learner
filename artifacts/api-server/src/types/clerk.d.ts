declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId?: string | null;
        subject?: string | null;
        sessionId?: string | null;
        [key: string]: unknown;
      };
    }
  }
}

export {};
