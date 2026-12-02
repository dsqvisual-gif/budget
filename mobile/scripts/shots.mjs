// Скриншоты web-версии приложения в размере телефона (для проверки дизайна в CI)
import { chromium } from 'playwright';
const base = process.env.BASE || 'http://localhost:8765';
const out = process.env.OUT || 'shots';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) });
const shot = async n => { await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${n}.png` }) };
await p.goto(base + '/'); await p.waitForTimeout(2500); await shot('01-login');
await p.getByText('Попробовать без регистрации').click(); await p.waitForTimeout(1500); await shot('02-overview');
for (const [n, path] of [['03-ops', '/ops'], ['04-plans', '/plans'], ['05-more', '/more'], ['06-wallets', '/wallets'], ['07-prefs', '/prefs'], ['08-tx', '/tx'], ['09-plan', '/plan'], ['10-email', '/email']]) {
  await p.goto(base + path); await p.waitForTimeout(1800); await shot(n);
}
await p.goto(base + '/plans'); await p.waitForTimeout(1500); await p.getByText('График платежей').first().click(); await shot('11-plan-schedule');
console.log(JSON.stringify(errs.slice(0, 30), null, 1));
await b.close();
