import { open } from './sh.mjs';
const b = await open(1366, 820);
await b.loginCustomer('report_tester', 'Report1234');
// M1.5 redeem — invalid (not enough points)
await b.go('customer/dashboard.php#rewards', 3000);
await b.scrollTo('[data-id] .reward-progress, .reward.is-locked');
await b.shot('M1_5_Redeem_invalid_locked');
await b.go('customer/cafe.php?id=1', 2500);
await b.js(`[...document.querySelectorAll('[data-dish]')].find((e)=>e.innerText.includes('95 Cafe bandung Latte')).click()`); await b.wait(1000);
for (let i = 0; i < 6; i++) await b.js(`document.querySelector('#dish-form [data-qty="1"]').click()`);
await b.js(`document.querySelector('#dish-form [type=submit]').click()`); await b.wait(1500);
await b.go('customer/checkout.php', 4000);
await b.js(`document.querySelector('.voucher[data-code]').click()`); await b.wait(1800);
await b.shot('M4_5_Checkout_valid_input');
await b.js(`document.getElementById('pay-btn').click()`); await b.wait(9000);
const ev = (o) => b.p.send('Input.dispatchMouseEvent', o);
async function clickAt(x, y) { await ev({ type: 'mouseMoved', x, y }); await ev({ type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await ev({ type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await b.wait(400); }
const key = async (k, code, mod = 0) => { await b.p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, windowsVirtualKeyCode: code, modifiers: mod }); await b.p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: code, modifiers: mod }); };
async function type(x, y, text) { await clickAt(x, y); await key('a', 65, 2); await key('Backspace', 8); await b.p.send('Input.insertText', { text }); await b.wait(400); }
const F = { num: [830, 383], exp: [860, 422], cvc: [1010, 422], name: [950, 489], pay: [952, 694] };
async function card(num) { await type(...F.num, num); await type(...F.exp, '1234'); await type(...F.cvc, '123'); await type(...F.name, 'Report Tester'); }
await card('4242424242424242');
await b.shot('M4_5_Pay_valid_input');
await clickAt(...F.pay); await b.wait(20000);
console.log(await b.js('location.href'));
await b.shot('M4_5_Pay_valid_after');
await b.shot('M9_1_Receipt_valid_full', { full: true });
await b.close();
