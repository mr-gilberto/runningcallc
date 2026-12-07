import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../app/api/plan/route.ts';
import { GET } from '../app/api/methods/route.ts';
import { createPlan } from '../lib/training/planner.ts';
import type { PlanInput } from '../lib/training/types.ts';

const input: PlanInput = { distanceKm: 21.0975, goalSeconds: 5340, methodId: 'daniels', startDate: '2026-12-07', weeklyKm: 35, daysPerWeek: 5 };
const request = (body: string, type = 'application/json'): Request => new Request('https://ritmo.test/api/plan', { method: 'POST', headers: { 'Content-Type': type }, body });

test('HTTP API and instant browser engine return exactly the same plan', async () => {
  const response = await POST(request(JSON.stringify(input)));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), JSON.parse(JSON.stringify(createPlan(input))));
});
test('API serves methods and rejects invalid or oversized requests', async () => {
  const catalogue = await GET().json() as { methods: unknown[] };
  assert.equal(catalogue.methods.length, 6);
  assert.equal((await POST(request('{}', 'text/plain'))).status, 415);
  assert.equal((await POST(request('{'))).status, 400);
  assert.equal((await POST(request('{}'))).status, 400);
  assert.equal((await POST(request(' '.repeat(20000)))).status, 413);
  const invalid = await POST(request(JSON.stringify({ ...input, startDate: '2027-02-30' })));
  assert.equal(invalid.status, 400);
});
