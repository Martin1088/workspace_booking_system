/**
 * The acceptance gate for the demo build: load it in a real browser at phone
 * size, pick both roles, visit every page, book and cancel a desk, book every
 * week, upload a floor plan, and fail if a single request
 * went to /api/, the page logged an error, or axe-core finds a WCAG 2.1 A/AA
 * violation on a whole page.
 *
 * "No request to a server" is the one property the demo exists for, and the
 * one most easily lost: a new HttpClient call to an endpoint DemoBackend does
 * not know, and the demo starts talking to a server that is not there.
 *
 * The axe run here is the page-level half of the accessibility checks. The
 * component specs (src/testing/a11y.ts) switch off the rules that need a whole
 * document - landmarks, one h1, lang, skip link, title - and render without
 * data; here every page is checked complete and filled with the seed bookings.
 * Each violation is printed as id, impact and selectors, without node HTML.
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
const AXE_SOURCE = require.resolve('axe-core/axe.min.js');
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];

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
// Phone first: the layout under test is the one with the tab bar at the bottom.
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

const apiRequests = [];
const errors = [];
page.on('request', r => { if (new URL(r.url()).pathname.includes('/api/')) apiRequests.push(`${r.method()} ${r.url()}`); });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });

const settle = () => page.waitForTimeout(600);
const go = async route => { await page.evaluate(r => { location.hash = '#' + r; }, route); await settle(); };
const status = () => page.locator('[role="status"]').innerText();
const focused = () => page.evaluate(() => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim() ?? '');

const PAGES = ['/today', '/weekday', '/office-layout', '/room/2', '/room/2/someone-else', '/room/2/weekly'];
const ADMIN_PAGES = ['/admin-create', '/admin/room/2', '/admin/office/1', '/admin/office/new', '/admin/office/1/new-room', '/admin/office/1/floor-plan'];

const a11yFindings = [];
async function axe(label) {
  if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: AXE_SOURCE });
  const violations = await page.evaluate(
    tags => window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] })
      .then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.map(n => n.target.join(' ')) }))),
    AXE_TAGS,
  );
  for (const v of violations) a11yFindings.push(`${label}: ${v.impact}: ${v.id} - ${v.help} [${v.targets.join(', ')}]`);
  console.log(`  ${''.padEnd(36)} axe: ${violations.length ? violations.map(v => v.id).join(', ') : 'no violations'}`);
}

async function visit(hash) {
  await page.goto(BASE + hash);
  await settle();
  const h = await page.locator('h1, h2, h3').first().textContent().catch(() => '(no heading)');
  console.log(`  ${hash.padEnd(22)} ${page.url().split('#')[1] ?? ''}  "${(h ?? '').trim()}"`);
}

console.log('Signed out:');
await visit('#/today');
if (!page.url().includes('#/login')) errors.push('signed-out visit to /today did not land on /login');
await axe('signed out /login');
await visit('#/register');
await axe('signed out /register');

for (const role of ['user', 'admin']) {
  console.log(`As ${role}:`);
  await page.goto(BASE + '#/login');
  await settle();
  await page.getByRole('button', { name: new RegExp(`\\(${role}\\)`) }).click();
  await settle();
  // In-app navigation keeps the in-memory session; a full reload would sign out.
  for (const route of [...PAGES, ...(role === 'admin' ? ADMIN_PAGES : [])]) {
    await page.evaluate(r => { location.hash = '#' + r; }, route);
    await settle();
    console.log(`  ${route.padEnd(36)} ${await page.title()}`);
    if (!page.url().endsWith('#' + route)) errors.push(`${role}: ${route} redirected to ${page.url()}`);
    await axe(`${role} ${route}`);
  }
  if (role === 'user') {
    await page.evaluate(() => { location.hash = '#/admin-create'; });
    await settle();
    if (!page.url().endsWith('#/today')) errors.push(`user reached /admin-create (${page.url()})`);
  }
}

console.log('Skip link on /today:');
await page.evaluate(() => { location.hash = '#/today'; });
await settle();
// The demo bar sits above the app; without it (production) the skip link is
// the page's first Tab stop. Start from the bar's last control.
await page.getByRole('button', { name: 'Reset demo' }).focus();
await page.keyboard.press('Tab');
const firstStop = await page.evaluate(() => document.activeElement?.textContent?.trim());
await page.keyboard.press('Enter');
const afterSkip = await page.evaluate(() => document.activeElement?.id);
console.log(`  first Tab stop after the demo bar "${firstStop}", Enter moves focus to #${afterSkip}`);
if (firstStop !== 'Skip to main content') errors.push(`first Tab stop after the demo bar on /today is "${firstStop}", not the skip link`);
if (afterSkip !== 'main-content') errors.push(`skip link moved focus to "${afterSkip}", not #main-content`);
if (!page.url().endsWith('#/today')) errors.push(`skip link navigated to ${page.url()}`);

console.log('Book and cancel on /today:');
await go('/today');
const join = page.getByRole('button', { name: /^Join / }).first();
const room = (await join.innerText()).replace(/^Join\s*/, '').trim() || (await join.textContent()).replace(/^\s*Join\s*/, '').trim();
await join.click();
await settle();
let said = await status();
console.log(`  joined ${room}: "${said}", focus on "${await focused()}"`);
if (!said.startsWith(`You joined ${room}`)) errors.push(`joining ${room} announced "${said}"`);
if (await focused() !== `Leave ${room}`) errors.push(`after joining, focus is on "${await focused()}", not on "Leave ${room}"`);
await page.getByRole('button', { name: `Leave ${room}` }).click();
await settle();
said = await status();
console.log(`  left: "${said}"`);
if (!said.startsWith(`You left ${room}`)) errors.push(`leaving ${room} announced "${said}"`);

console.log('Book every week:');
await go('/room/3/weekly');
await page.getByRole('button', { name: /^Book / }).click();
await settle();
const alert = await page.getByRole('alert').innerText().catch(() => '');
if (!alert.includes('Choose at least one day.')) errors.push(`weekly booking without a day showed "${alert}"`);
await axe('weekly booking with error');
await page.getByLabel('Monday').check();
await page.getByLabel('Thursday').check();
await page.getByLabel('For how many weeks').selectOption({ label: '2 weeks' });
await page.getByRole('button', { name: 'Book 4 days' }).click();
await settle();
said = await status();
console.log(`  "${said}"`);
if (!/^Booked Room 1\.03\. Every Monday and Thursday from .+: 4 days\.$/.test(said)) errors.push(`weekly booking announced "${said}"`);
if (!/#\/room\/3\?date=/.test(page.url())) errors.push(`weekly booking ended on ${page.url()}`);

console.log('Upload a floor plan:');
await go('/admin/office/2/floor-plan');
// A 1x1 PNG.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
await page.getByLabel('Picture').setInputFiles({ name: 'plan.png', mimeType: 'image/png', buffer: png });
await page.getByLabel('Describe the plan in one sentence').fill('Two rooms, Room A by the window.');
await page.waitForTimeout(200);
await axe('floor plan form, filled');
await page.getByRole('button', { name: 'Save floor plan' }).click();
await settle();
said = await status();
console.log(`  "${said}"`);
if (said !== 'Floor plan of Heidelberg saved.') errors.push(`floor plan upload announced "${said}"`);
await go('/office-layout');
const alts = await page.locator('figure img').evaluateAll(imgs => imgs.map(i => i.alt));
if (!alts.includes('Two rooms, Room A by the window.')) errors.push(`offices page shows alt texts ${JSON.stringify(alts)}`);

console.log('Wide screen:');
await page.setViewportSize({ width: 1280, height: 900 });
for (const route of ['/today', '/weekday', '/admin-create']) {
  await go(route);
  console.log(`  ${route}`);
  await axe(`wide ${route}`);
}

await browser.close();

if (apiRequests.length) console.error('Requests to /api/:\n  ' + apiRequests.join('\n  '));
if (errors.length) console.error('Errors:\n  ' + errors.join('\n  '));
if (a11yFindings.length) console.error('Accessibility (axe, WCAG 2.1 A/AA):\n  ' + a11yFindings.join('\n  '));
if (apiRequests.length || errors.length || a11yFindings.length) process.exit(1);
console.log('OK: no request to /api/, no console error, no axe violation.');
