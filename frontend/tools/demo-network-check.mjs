/**
 * The acceptance gate for the demo build: load it in a real browser, pick both
 * roles, visit every page, book and cancel a desk, and fail if a single request
 * went to /api/ or the page logged an error.
 *
 * "No request to a server" is the one property the demo exists for, and the
 * one most easily lost: a new HttpClient call to an endpoint DemoBackend does
 * not know, and the demo starts talking to a server that is not there.
 *
 * The built bundle has to be served already, under /workspace_booking_system/
 * (the --base-href of `npm run build:demo`). From frontend/:
 *
 *   npm run build:demo
 *   mkdir -p serve && ln -sfn "$PWD/dist/demo/browser" serve/workspace_booking_system
 *   (cd serve && python3 -m http.server 8099 --bind 127.0.0.1) &
 *   npm run check:demo
 *   kill %1 && rm -rf serve
 *
 * Needs Playwright with Chromium (CI: `npm i --no-save playwright && npx playwright install --with-deps chromium`).
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = process.env.DEMO_PORT ?? '8099';
const BASE = `http://127.0.0.1:${PORT}/workspace_booking_system/`;

try {
  const res = await fetch(BASE, { signal: AbortSignal.timeout(3000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
} catch (e) {
  console.error(`FAILED: nothing usable at ${BASE} (${e.message}). Serve the built bundle first, see the header of this file.`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage();

const apiRequests = [];
const errors = [];
page.on('request', r => { if (new URL(r.url()).pathname.includes('/api/')) apiRequests.push(`${r.method()} ${r.url()}`); });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });

const settle = () => page.waitForTimeout(600);

async function visit(hash) {
  await page.goto(BASE + hash);
  await settle();
  const h = await page.locator('h1, h2, h3').first().textContent().catch(() => '(no heading)');
  console.log(`  ${hash.padEnd(22)} ${page.url().split('#')[1] ?? ''}  "${(h ?? '').trim()}"`);
}

console.log('Signed out:');
await visit('#/today');
if (!page.url().includes('#/login')) errors.push('signed-out visit to /today did not land on /login');

for (const role of ['user', 'admin']) {
  console.log(`As ${role}:`);
  await page.goto(BASE + '#/login');
  await settle();
  await page.getByRole('button', { name: new RegExp(`\\(${role}\\)`) }).click();
  await settle();
  // In-app navigation keeps the in-memory session; a full reload would sign out.
  for (const route of ['/today', '/weekday', '/office-layout', ...(role === 'admin' ? ['/admin-create'] : [])]) {
    await page.evaluate(r => { location.hash = '#' + r; }, route);
    await settle();
    console.log(`  ${route.padEnd(22)} ${page.url().split('#')[1]}`);
    if (!page.url().endsWith('#' + route)) errors.push(`${role}: ${route} redirected to ${page.url()}`);
  }
}

console.log('Book and cancel on /today:');
await page.evaluate(() => { location.hash = '#/today'; });
await settle();
const before = await page.getByRole('button', { name: 'Delete' }).count();
const select = page.locator('select#allrooms').first();
if (await select.count()) {
  await select.selectOption({ index: 3 });
  await page.getByRole('button', { name: 'Join Room' }).first().click();
  await settle();
} else {
  errors.push('no room select on /today');
}
const after = await page.getByRole('button', { name: 'Delete' }).count();
console.log(`  delete buttons: ${before} -> ${after}`);
if (after !== before + 1) errors.push(`joining a room should add one participant (${before} -> ${after})`);
if (after > 0) {
  await page.getByRole('button', { name: 'Delete' }).first().click();
  await settle();
}

await browser.close();

if (apiRequests.length) console.error('Requests to /api/:\n  ' + apiRequests.join('\n  '));
if (errors.length) console.error('Errors:\n  ' + errors.join('\n  '));
if (apiRequests.length || errors.length) process.exit(1);
console.log('OK: no request to /api/, no console error.');
