import { z, ZodError } from 'zod';

import { HttpError, request } from './client';

const schema = z.object({ id: z.number() });

const respond = (status: number, body: unknown) => {
  jest.mocked(fetch).mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response);
};

describe('request', () => {
  it('returns the parsed body', async () => {
    respond(200, { id: 4, extra: 'dropped' });
    await expect(request('/x', { schema })).resolves.toEqual({ id: 4 });
  });

  it('throws the status on a failed response', async () => {
    respond(503, {});
    await expect(request('/x', { schema })).rejects.toMatchObject({
      name: 'HttpError',
      status: 503,
    });
    expect(new HttpError(404).message).toBe('Request failed with 404');
  });

  it('treats a 200 in the wrong shape as an error, not data', async () => {
    respond(200, { id: 'four' });
    await expect(request('/x', { schema })).rejects.toBeInstanceOf(ZodError);
  });

  it('sends the idempotency key and a JSON body on a write', async () => {
    respond(200, { id: 1 });
    await request('/x', { schema, method: 'POST', body: { a: 1 }, idempotencyKey: 'k-1' });
    expect(jest.mocked(fetch).mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: '{"a":1}',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'k-1' },
    });
  });
});
