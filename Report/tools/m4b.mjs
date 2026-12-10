import { open } from './sh.mjs';
const b = await open(1366, 820);
await b.loginCustomer('report_tester', 'Report1234');
await b.go('customer/cafe.php?id=1', 2500);
await b.js(`[...document.querySelectorAll('[data-dish]')].find((e)=>e.innerText.includes('95 Cafe bandung Latte')).click()`); await b.wait(1000);
await b.js(`document.querySelector('#dish-form [type=submit]').click()`); await b.wait(1500);
await b.go('customer/checkout.php', 3000);
console.log(await b.js('location.href'), await b.js(`document.getElementById('voucher-list')?.innerText`)); await b.wait(3000); await b.js(`document.querySelector('.voucher[data-code]').click()`); await b.wait(1500);
await b.shot('M4_5_Checkout_voucher_applied');
await b.js(`document.getElementById('pay-btn').click()`); await b.wait(9000);
console.log(await b.js('location.href'));
const ev = (o) => b.p.send('Input.dispatchMouseEvent', o);
async function clickAt(x, y) { await ev({ type: 'mouseMoved', x, y }); await ev({ type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await ev({ type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await b.wait(400); }
const key = async (k, code, mod = 0) => { await b.p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, windowsVirtualKeyCode: code, modifiers: mod }); await b.p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: code, modifiers: mod }); };
async function type(x, y, text) { await clickAt(x, y); await key('a', 65, 2); await key('Backspace', 8); await b.p.send('Input.insertText', { text }); await b.wait(400); }
const F = { num: [830, 383], exp: [860, 422], cvc: [1010, 422], name: [950, 489], pay: [952, 694] };
async function card(num) { await type(...F.num, num); await type(...F.exp, '1234'); await type(...F.cvc, '123'); await type(...F.name, 'Report Tester'); }
await card('4000000000000002');
await b.shot('M4_5_Pay_invalid_input');
await clickAt(...F.pay); await b.wait(9000);
await b.shot('M4_5_Pay_invalid_after');
await b.close();
