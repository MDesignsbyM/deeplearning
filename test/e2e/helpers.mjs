// Page-test helpers: one local server and one Chromium per test process,
// a fresh iPhone 13 context per openApp call.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../../dev/serve.mjs';

export const SORTABLE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js';
const SORTABLE_JS = readFileSync(new URL('../vendor/Sortable.min.js', import.meta.url));

const { chromium, devices } = createRequire(import.meta.url)('playwright');
let server = null, browser = null;

export const startServer = () => serve({ port: 0 });
export const fixture = name => JSON.parse(readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), 'utf8'));

export async function openApp({ seed = null, nodb = false, delayMs = 0, testHooks = {}, sortable = true, viewport = null, reducedMotion = null } = {}) {
  server ||= await startServer();
  browser ||= await chromium.launch();
  const { defaultBrowserType, ...iphone } = devices['iPhone 13'];
  const context = await browser.newContext({ ...iphone, deviceScaleFactor: 1, ...(viewport && { viewport }), ...(reducedMotion && { reducedMotion }) });
  const origin = new URL(server.url).origin;
  // Outside hosts answer empty, so tests run offline and quietly; Sortable is served
  // from a byte-identical copy (its integrity hash must match) unless sortable is false.
  await context.route(u => u.origin !== origin, route => {
    if (sortable && route.request().url() === SORTABLE_URL) {
      return route.fulfill({ status: 200, body: SORTABLE_JS, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    }
    return route.fulfill({ status: 200, body: '', contentType: route.request().resourceType() === 'stylesheet' ? 'text/css' : 'text/javascript' });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(c => {
    window.__SEED__ = c.seed; window.__NODB__ = c.nodb; window.__DELAY__ = c.delayMs; window.__FEED_TEST__ = c.testHooks;
  }, { seed, nodb, delayMs, testHooks });
  await page.goto(server.url + '/');
  return {
    page, browser, errors,
    dump: () => page.evaluate(() => window.__fakeDb._dump()),
    write: (path, data) => page.evaluate(([p, d]) => window.__fakeDb._write(p, d), [path, data]),
    close: () => context.close(),
  };
}

export async function shutdown() {
  await browser?.close(); await server?.close();
  browser = server = null;
}
