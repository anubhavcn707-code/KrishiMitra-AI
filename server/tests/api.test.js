import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { createApp } from '../src/index.js';

function invokeApp(app, { method = 'GET', url = '/', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = { ...headers };

    if (body !== null) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body);
      req.headers['content-type'] = req.headers['content-type'] || 'application/json';
      req.headers['content-length'] = String(Buffer.byteLength(payload));
      req.push(payload);
    }
    req.push(null);

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      const result = origEnd(chunk, encoding, cb);
      const rawBody = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = JSON.parse(rawBody);
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, headers: res.getHeaders(), body: rawBody, json });
      return result;
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

test('Express API health, voice status, dashboard stats, and escalation evaluation routes', async () => {
  const app = createApp();

  const healthRes = await invokeApp(app, { method: 'GET', url: '/api/health' });
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.json.ok, true);
  assert.equal(healthRes.json.models.stt, 'prisma-v3.0');
  assert.equal(healthRes.json.models.llm, 'evon-v3.5');
  assert.equal(healthRes.json.models.tts, 'timbre-v3.0');

  const statsRes = await invokeApp(app, { method: 'GET', url: '/api/dashboard/stats' });
  assert.equal(statsRes.status, 200);
  assert.equal(statsRes.json.ok, true);
  assert.ok(Array.isArray(statsRes.json.officerFeed));
  assert.ok(statsRes.json.officerFeed.every((r) => r.isSynthetic === true));

  const evalRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/dashboard/escalation-evaluate',
    body: {
      symptoms: ['Sudden widespread crop wilting'],
      affectedArea: '4 acres',
    },
  });
  assert.equal(evalRes.status, 200);
  assert.equal(evalRes.json.riskLevel, 'HIGH');
  assert.equal(evalRes.json.escalationRequired, true);
  assert.equal(evalRes.json.escalationRuleId, 'SUDDEN_WIDESPREAD_WILTING');

  const sttRes = await invokeApp(app, { method: 'POST', url: '/api/voice/stt' });
  assert.equal(sttRes.status, 400);
  assert.equal(sttRes.json.errorCode, 'MISSING_AUDIO');

  const corsRes = await invokeApp(app, {
    method: 'GET',
    url: '/api/health',
    headers: { origin: 'https://hidden-cake-0919.anubhavcn707.workers.dev' },
  });
  assert.equal(corsRes.status, 200);
  assert.equal(
    corsRes.headers['access-control-allow-origin'],
    'https://hidden-cake-0919.anubhavcn707.workers.dev'
  );
  assert.equal(corsRes.headers['cross-origin-resource-policy'], 'cross-origin');

  const preflightRes = await invokeApp(app, {
    method: 'OPTIONS',
    url: '/api/reports',
    headers: {
      origin: 'https://hidden-cake-0919.anubhavcn707.workers.dev',
      'access-control-request-method': 'POST',
    },
  });
  assert.equal(preflightRes.status, 204);
  assert.equal(
    preflightRes.headers['access-control-allow-origin'],
    'https://hidden-cake-0919.anubhavcn707.workers.dev'
  );
});
