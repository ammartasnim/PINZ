import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://localhost:4173';
const SHOTS = 'C:/Users/USER/AppData/Local/Temp/opencode/pinz-repro';
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-first-run', '--disable-gpu'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });

const logs = [];
page.on('console', (m) => {
  const t = m.text();
  if (t.includes('[TABDEBUG]') || t.toLowerCase().includes('error')) logs.push(t);
});
page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));

async function state(label) {
  const tabs = await page.$$eval('.xp-tab-btn', (els) => els.map((e) => e.textContent.trim()));
  await page.screenshot({ path: `${SHOTS}/${label}.png` });
  console.log(`\n== ${label} ==`);
  console.log('  url :', page.url().replace(BASE, ''));
  console.log('  tabs:', JSON.stringify(tabs));
  return tabs;
}

// Client-side navigate without full reload (pushState + popstate wakes React Router)
async function spaGo(path) {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await sleep(450);
}

try {
  // STEP 0 — boot diagnostics: did the app/navbar/taskbar actually render?
  await page.goto(`${BASE}/contact`, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await sleep(2500);
  const probe = await page.evaluate(() => ({
    url: location.href,
    bodyChildren: document.body.children.length,
    rootLen: document.getElementById('root')?.innerHTML.length ?? -1,
    navCount: document.querySelectorAll('nav').length,
    xpTabCount: document.querySelectorAll('.xp-tab-btn').length,
    closeBtns: document.querySelectorAll('button[title="Close"]').length,
    cartTrayBtn: document.querySelectorAll('button[title="Cart"]').length,
    tabBtnAnyButtonSample: [...document.querySelectorAll('nav button')].slice(0, 8).map((b) => b.title || b.textContent.trim().slice(0, 14)),
  }));
  console.log('\n== PROBE ==\n', JSON.stringify(probe, null, 2));
  await page.screenshot({ path: `${SHOTS}/0-probe.png`, fullPage: false });

  // STEP 1 — boot straight into Contact
  await page.waitForSelector('.xp-tab-btn', { timeout: 8000 }).catch(() => console.log('  (.xp-tab-btn still absent after probe)'));
  const t1 = await state('1-initial-contact');

  // STEP 2 — open Cart via tray icon (client-side nav, adds second tab)
  await page.click('button[title="Cart"]');
  await sleep(550);
  const t2 = await state('2-opened-cart');

  // STEP 3 — close CART (focused, rightmost tab)
  let btns = await page.$$('button[title="Close"]');
  console.log(`\n  [found ${btns.length} close buttons] clicking LAST one...`);
  if (btns.length) await btns[btns.length - 1].click();
  else console.log('  !!! NO CLOSE BUTTONS IN DOM');
  await sleep(550);
  const t3 = await state('3-after-close-cart');
  console.log(`  VERDICT: ${t3.length === 1 && !t3.join().includes('Cart') ? 'PASS' : 'FAIL'} (expected [Contact], got ${JSON.stringify(t3)})`);

  // STEP 4 — close CONTACT (focused, now the only tab)
  btns = await page.$$('button[title="Close"]');
  console.log(`  [found ${btns.length} close buttons] clicking LAST one...`);
  if (btns.length) await btns[btns.length - 1].click();
  await sleep(550);
  const t4 = await state('4-after-close-contact');
  console.log(`  VERDICT: ${t4.length === 0 ? 'PASS' : 'FAIL'} (expected [], got ${JSON.stringify(t4)})`);

  // STEP 5 — rebuild stack [Contact, Cart] then rapid double-close (both clicks <50ms apart)
  await spaGo('/contact');
  await page.click('button[title="Cart"]');
  await sleep(500);
  await state('5a-rebuilt-two-tabs');
  const t5a = await page.$$eval('.xp-tab-btn', (els) => els.map((e) => e.textContent.trim()));
  console.log(`  VERDICT: ${t5a.length === 2 ? 'PASS' : 'FAIL'} (expected [Contact, Cart], got ${JSON.stringify(t5a)})`);
  btns = await page.$$('button[title="Close"]');
  if (btns.length >= 2) {
    await btns[btns.length - 1].click(); // close Cart -> should land on Contact
    await btns[btns.length - 2].click(); // immediately close Contact -> should land on '/'
    await sleep(700);
    const t5 = await state('5b-after-rapid-double-close');
    console.log(`  VERDICT: ${t5.length === 0 ? 'PASS' : 'FAIL'} (expected [], got ${JSON.stringify(t5)})`);
  } else {
    console.log('  SKIP: fewer than 2 close buttons present');
  }

  // STEP 6 — drag-across-the-x simulation: press on x, wiggle 8px, release
  await spaGo('/contact');
  await page.click('button[title="Cart"]');
  await sleep(500);
  const target = (await page.$$('button[title="Close"]')).pop();
  const box = await target.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 8, box.y + box.height / 2 + 3, { steps: 4 });
    await page.mouse.up();
    await sleep(550);
    const t6 = await state('6-after-draggy-click-on-cart-x');
    console.log(`  VERDICT: ${t6.length === 1 ? 'PASS' : 'FAIL'} (expected [Contact], got ${JSON.stringify(t6)})`);
  }
} catch (err) {
  console.log('\nSCRIPT ERROR:', err.message);
} finally {
  console.log('\n===== CAPTURED CONSOLE =====');
  logs.forEach((l) => console.log('  ', l));
  await browser.close();
}
