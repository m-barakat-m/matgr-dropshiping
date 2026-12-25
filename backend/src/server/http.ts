import type { IncomingMessage, ServerResponse } from 'node:http';

export type Body = Record<string, unknown>;

export class HttpError extends Error {
  readonly status: number;
  readonly details: { field: string; code: string }[];
  constructor(status: number, code: string, details: { field: string; code: string }[] = []) {
    super(code);
    this.status = status;
    this.details = details;
  }
}

export const invalid = (field: string): HttpError =>
  new HttpError(400, 'VALIDATION_ERROR', [{ field, code: 'INVALID' }]);

export function text(body: Body, field: string, min = 1, max = 254): string {
  const value = body[field];
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) throw invalid(field);
  return value;
}

export async function readBody(request: IncomingMessage): Promise<Body> {
  let raw = '';
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 16_384) throw new HttpError(413, 'VALIDATION_ERROR');
  }
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as Body;
  } catch { /* يعالج أدناه */ }
  throw new HttpError(400, 'VALIDATION_ERROR');
}

export function send(response: ServerResponse, status: number, data?: unknown, meta?: object): void {
  if (data === undefined) {
    response.writeHead(status).end();
    return;
  }
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify({ success: true, data, meta }));
}
