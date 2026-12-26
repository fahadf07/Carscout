import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { app } from './app.js';

// A fake model endpoint: first asks for two tools, then answers. No key or network needed.
const requests = [];
const call = (id, name, args) => ({ id, type: 'function', function: { name, arguments: JSON.stringify(args) } });
const fake = createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  requests.push(JSON.parse(body));
  const message = requests.length === 1
    ? { role: 'assistant', content: null, tool_calls: [
        call('a', 'search_inventory', { bodyStyle: ['SUV'], drivetrain: ['AWD'], maxPrice: 30000 }),
        call('b', 'apply_filters', { bodyStyle: ['SUV'], maxPrice: 30000 })] }
    : { role: 'assistant', content: 'Try the RAV4 [[cs-001]] [[made-up]].' };
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ id: 'r', object: 'chat.completion', choices: [{ index: 0, message, finish_reason: 'stop' }] }));
});

let server, base;
before(async () => {
  await new Promise((r) => fake.listen(0, r));
  process.env.LLM_PROVIDER = 'gemini';
  process.env.LLM_API_KEY = 'test';
  process.env.LLM_BASE_URL = `http://127.0.0.1:${fake.address().port}/v1`;
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => { server.close(); fake.close(); });

const get = async (path) => (await fetch(base + path)).json();

test('filters and sorting', async () => {
  const { results, total } = await get('/vehicles?bodyStyle=SUV&drivetrain=AWD&maxPrice=30000&sort=price_asc');
  assert.ok(total >= 4);
  assert.ok(results.every((c) => c.bodyStyle === 'SUV' && c.drivetrain === 'AWD' && c.price <= 30000));
  assert.deepEqual(results.map((c) => c.price), results.map((c) => c.price).sort((a, b) => a - b));
});

test('radius search', async () => {
  const { results } = await get('/vehicles?postal=K1P&radiusKm=50');
  assert.ok(results.length > 0 && results.every((c) => c.city === 'Ottawa'));
  assert.equal((await get('/vehicles?postal=ZZZ&radiusKm=5')).warnings.length, 1);
});

test('detail, images and 404', async () => {
  assert.equal((await get('/vehicles/cs-001')).make, 'Toyota');
  assert.equal((await fetch(base + '/images/cs-001/2.svg')).status, 200);
  assert.equal((await fetch(base + '/vehicles/nope')).status, 404);
});

test('chat runs the tool loop and returns only real cards', async () => {
  const res = await fetch(base + '/chat', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'AWD SUV under 30k, show me' }] }),
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(data.listings.map((c) => c.id), ['cs-001']);
  assert.equal(data.reply, 'Try the RAV4.');
  assert.deepEqual(data.actions.filters, { bodyStyle: ['SUV'], maxPrice: 30000 });
  const outputs = requests[1].messages.filter((m) => m.role === 'tool');
  assert.equal(outputs.length, 2);
  assert.ok(JSON.parse(outputs[0].content).total >= 4);
});

test('chat rejects bad input', async () => {
  const res = await fetch(base + '/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"messages":[]}' });
  assert.equal(res.status, 400);
});
