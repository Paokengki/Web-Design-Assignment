import { open } from './sh.mjs';
import { execSync } from 'node:child_process';
const SP = 'C:/Users/User/AppData/Local/Temp/claude/c74f433d7ae12d1e/0dd12812-caaa-4ada-8aae-5f9a3b821b3a/scratchpad';
const sql = (s) => execSync(`php q.php "${s}"`, { cwd: SP }).toString();
const b = await open(1366, 820);
await b.loginCustomer('report_tester', 'Report1234');
// 4.1 add to cart — invalid (dish sold out between opening and adding)
sql("UPDATE Food SET Is_available=1 WHERE Name='Report Test Latte' AND Restaurant_ID=1");
await b.go('customer/cafe.php?id=1', 2500);
const dish = (n) => `[...document.querySelectorAll('[data-dish]')].find((e)=>e.innerText.includes(${JSON.stringify(n)}))`;
await b.js(`${dish('Report Test Latte')}.scrollIntoView({block:'center'}); ${dish('Report Test Latte')}.click()`); await b.wait(1000);
sql("UPDATE Food SET Is_available=0 WHERE Name='Report Test Latte' AND Restaurant_ID=1");
await b.shot('M4_1_Add_invalid_input');
await b.js(`document.querySelector('#dish-form [type=submit]').click()`); await b.wait(1200);
await b.shot('M4_1_Add_invalid_after');
// valid add
await b.go('customer/cafe.php?id=1', 2500);
await b.js(`${dish('95 Cafe bandung Latte')}.scrollIntoView({block:'center'}); ${dish('95 Cafe bandung Latte')}.click()`); await b.wait(1000);
await b.js(`document.querySelector('#dish-form [data-qty="1"]').click()`); await b.wait(300);
await b.shot('M4_1_Add_valid_input');
await b.js(`document.querySelector('#dish-form [type=submit]').click()`); await b.wait(1500);
await b.shot('M4_1_Add_valid_after');
await b.js(`${dish('95 Face watermelon Lychee Waffle')}.click()`); await b.wait(900);
await b.js(`document.querySelector('#dish-form [type=submit]').click()`); await b.wait(1500);
// 4.2 view cart
await b.js(`document.querySelector('[data-cart-open]').click()`); await b.wait(1000);
await b.shot('M4_2_Cart_view_valid');
// 4.3 update quantity
await b.js(`[...document.querySelectorAll('.line')].find((l)=>l.innerText.includes('bandung')).querySelector('[data-step="1"]').click()`); await b.wait(1200);
await b.shot('M4_3_Qty_increase_after');
// 4.4 remove line (step -1 at qty 1 = trash)
await b.js(`[...document.querySelectorAll('.line')].find((l)=>l.innerText.includes('Waffle')).querySelector('[data-step="-1"]').click()`); await b.wait(1300);
await b.shot('M4_4_Remove_line_after');
// clear cart: cancel
await b.js(`document.querySelector('[data-cart-clear]').click()`); await b.wait(800);
await b.shot('M4_4_Clear_confirm');
await b.click('Cancel', '', 800);
await b.shot('M4_4_Clear_cancel_after');
// 4.5 checkout page
await b.go('customer/checkout.php', 3000);
await b.shot('M4_5_Checkout_before', { full: true });
console.log(await b.js(`[...document.querySelectorAll('.voucher')].map(v=>v.innerText.replace(/\s+/g,' ')).join(' || ')`));
await b.close();
