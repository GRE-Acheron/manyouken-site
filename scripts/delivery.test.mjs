import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import worker from '../worker/index.ts';
import { imageIssue } from './image-check.mjs';

test('local menu image missing, empty or wrong case blocks validation', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dish-test-'));
  const file = join(dir, 'Dish.jpg');
  try {
    writeFileSync(file, '');
    assert.ok(imageIssue(dir, '/Dish.jpg'));
    writeFileSync(file, 'fixture');
    assert.equal(imageIssue(dir, '/Dish.jpg?v=1'), null);
    assert.ok(imageIssue(dir, '/dish.jpg'));
    unlinkSync(file);
    assert.ok(imageIssue(dir, '/Dish.jpg'));
  } finally {
    rmdirSync(dir);
  }
});

test('only configured roles can log in', async () => {
  const DB = { prepare() { return this }, bind() { return this }, async run() {} };
  const login = (passphrase, options = {}) => worker.fetch(new Request('https://example.test/api/login', {
    method: 'POST', body: JSON.stringify({ passphrase })
  }), { DB, ...options }, {});
  assert.equal((await login('')).status, 401);
  assert.equal((await login('example')).status, 401);
  const phrase = crypto.randomUUID();
  assert.equal((await login(phrase, {STAFF_PASSPHRASE:phrase})).status,401);
  const response = await login(phrase, {ADMIN_PASSPHRASE:phrase});
  assert.equal((await response.json()).role,'manager');
});

import { menuIndex, createMenuReader } from '../src/lib/menu-snapshot.js';
import { updateMedia, refreshMenu } from '../src/lib/menu-live.js';

test('menu rejects failed responses and isolates duplicate or malformed records', () => {
  assert.equal(menuIndex({ok:false, items:[{id:'a'}]}).size, 0);
  const map = menuIndex({ok:true, items:[null, {}, {id:'a'}, {id:'a'}, {id:'b', price:650}]});
  assert.equal(map.get('a'), null);
  assert.equal(map.get('b').price, 650);
});

test('photo and logo are reversible, omitted src leaves the card alone', () => {
  const classes = () => {
    const values = new Set();
    return { contains:k=>values.has(k), toggle:(k,on)=>on ? values.add(k) : values.delete(k) };
  };
  const el = () => ({
    classList:classes(), getAttribute(k){return this[k]}, setAttribute(k,v){this[k]=v},
    removeAttribute(k){delete this[k]}
  });
  const img = el(), figure = el(), card = el();
  figure.querySelector = () => img;
  card.querySelector = sel => sel === '.dish-card__media' ? figure : {textContent:'Tea'};
  for (const src of [null, '/tea.jpg', undefined, null]) {
    updateMedia(card, {src});
    const logo = src === null;
    assert.equal(img.src, logo ? '/brand/wordmark-vertical.png' : '/tea.jpg');
    assert.equal(img.classList.contains('dish-card__logo'), logo);
    assert.equal(figure.classList.contains('dish-card__media--empty'), logo);
    assert.equal(card.classList.contains('dish-card--media'), !logo);
    assert.equal(img.alt, logo ? '' : 'Tea');
    assert.equal(figure['aria-hidden'], logo ? 'true' : undefined);
  }
});

test('failed requests leave static menu intact', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', {status:503}));
  await refreshMenu('ja');
});

test('cards and filters share one request per language on the same page', async () => {
  let calls = 0;
  const read = createMenuReader(async () => {
    calls++;
    return Response.json({ok:true, items:[{id:'tea', price:500}]});
  });
  const [cards, filters] = await Promise.all([read('ja'), read('ja')]);
  assert.equal(calls, 1);
  assert.equal(cards, filters);
  assert.equal(cards.get('tea').price, 500);
  await read('en');
  assert.equal(calls, 2);
});

test('a page never mixes prices from different edge deployments, including rollback', async () => {
  for (const [page,api,expected] of [['A','B',0],['B','A',0],['A',null,0],['','B',0],['',null,1],['A','A',1]]) {
    const read=createMenuReader(async()=>Response.json({
      ok:true, releaseId:api, items:[{id:'tea',price:600}]
    }),()=>page);
    assert.equal((await read('ja')).size,expected);
  }
});
