import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp();

describe('probes and metrics', () => {
  it.each(['http://localhost:5173', 'https://droplink11x.vercel.app'])(
    'allows CORS preflight from %s',
    async (origin) => {
      const res = await request(app)
        .options('/api/shares')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type,x-owner-token');

      expect(res.status).toBe(204);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-methods']).toContain('POST');
      expect(res.headers['access-control-allow-headers']).toContain('x-owner-token');
    },
  );
  it('does not allow unlisted origins', async () => {
    const res = await request(app)
      .options('/api/shares')
      .set('Origin', 'https://not-droplink.example')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
  it('GET /healthz returns 200', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
  it('GET /readyz returns 503 when MongoDB is not connected', async () => {
    const res = await request(app).get('/readyz');
    expect(res.status).toBe(503);
    expect(res.body.checks.mongodb).toBe('down');
  });
  it('GET /metrics exposes Prometheus metrics', async () => {
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('droplink_active_rooms');
  });
  it('unknown routes return 404 JSON', async () => {
    expect((await request(app).get('/nope')).status).toBe(404);
  });
  it('hides x-powered-by and sets nosniff', async () => {
    const res = await request(app).get('/healthz');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});