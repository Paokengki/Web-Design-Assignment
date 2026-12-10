import { open } from './sh.mjs';
const b = await open(1366, 820, 9351);
await b.go('customer/cafe.php?id=1', 2500);
await b.js(`document.querySelector('[data-cart-open]').click()`); await b.wait(1000);
await b.shot('M4_2_Cart_empty_invalid');
await b.go('customer/cafe.php?id=1', 2500);
await b.js(`[...document.querySelectorAll('[data-dish]')].find((e)=>e.innerText.includes('95 Cafe bandung Latte')).click()`); await b.wait(1000);
for (let i = 0; i < 25; i++) await b.js(`document.querySelector('#dish-form [data-qty="1"]').click()`);
await b.wait(400); await b.shot('M4_3_Qty_limit_invalid_input');
await b.js(`document.querySelector('#dish-form [type=submit]').click()`); await b.wait(1500);
console.log('after add:', await b.js('location.href'));
await b.js(`document.querySelector('[data-cart-open]').click()`); await b.wait(1000);
await b.js(`document.querySelector('.line [data-step="1"]')?.click()`); await b.wait(1500);
await b.shot('M4_3_Qty_limit_invalid_after');
await b.js(`document.querySelector('[data-cart-clear]')?.click()`); await b.wait(700); await b.click('Clear cart', '', 1200);
for (const [p, n] of [['tracking/kitchen/orders.php', 'M6_2_Queue_access_invalid'], ['tracking/courier/deliveries.php', 'M5_3_Courier_access_invalid'], ['customer/reviews.php', 'M8_2_Reviews_signed_out_invalid']]) { await b.go(p, 2000); console.log(p, '->', await b.js('location.pathname')); await b.shot(n); }
await b.close();
