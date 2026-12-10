// Module 2 screenshots: promotions (manager).
import { open } from './sh.mjs';
const b = await open();
const act = (code, a) => b.js(`(() => { const h = [...document.querySelectorAll('[data-id]')].find((e) => e.innerText.includes(${JSON.stringify(code)}) && e.querySelector('[data-act="${a}"]')); if (!h) return 'no card'; h.scrollIntoView({block:'center'}); h.querySelector('[data-act="${a}"]').click(); return 'ok'; })()`);
const fresh = async () => { await b.go('admin/promos.php', 1800); await b.js(`document.querySelector('[data-promo-new]').click()`); await b.wait(700); };
const VALID = { Code: 'RPTTEST10', Title: 'Report test 10% off', Description: 'Created for the report test run', Discount_percent: '10', Max_redemptions: '50', Min_spend: '5', Points_cost: '0', Per_user_limit: '1', release: 'now', Expires_at: '2027-01-31T23:59' };

await b.loginStaff('aina.manager@cafedash.com', 'Staff@1234');
// 2.2 view board
await b.go('admin/promos.php', 2000); await b.shot('M2_2_Board_valid', { full: true });
await b.fill({ q: 'zzzz' }); await b.js(`(() => { const s = document.getElementById('promo-search'); s.value = 'zzzz'; s.dispatchEvent(new Event('input', {bubbles:true})); })()`); await b.wait(900); await b.shot('M2_2_Board_no_match');

// 2.1 create — invalid, duplicate, valid
await fresh(); await b.shot('M2_1_Create_before');
await b.fill({ Code: 'a!', Title: '', Discount_percent: '0', Per_user_limit: '0', release: 'schedule', Starts_at: '2027-01-10T10:00', Expires_at: '2027-01-01T10:00' });
await b.shot('M2_1_Create_invalid_input'); await b.submit('#promo-form'); await b.shot('M2_1_Create_invalid_after');
await fresh(); await b.fill({ ...VALID, Code: 'WELCOME15' }); await b.submit('#promo-form'); await b.shot('M2_1_Create_duplicate_after');
await fresh(); await b.fill(VALID); await b.shot('M2_1_Create_valid_input'); await b.submit('#promo-form', 2000); await b.shot('M2_1_Create_valid_after');

// 2.3 update — invalid then valid, then pause
await b.go('admin/promos.php', 1800); await act('RPTTEST10', 'edit'); await b.wait(700);
await b.fill({ Discount_percent: '150', Max_redemptions: 'abc' }); await b.shot('M2_3_Update_invalid_input'); await b.submit('#promo-form'); await b.shot('M2_3_Update_invalid_after');
await b.go('admin/promos.php', 1800); await act('RPTTEST10', 'edit'); await b.wait(700);
await b.fill({ Title: 'Report test 12% off', Discount_percent: '12' }); await b.shot('M2_3_Update_valid_input'); await b.submit('#promo-form', 2000); await b.shot('M2_3_Update_valid_after');
await act('RPTTEST10', 'toggle'); await b.wait(1200); await b.shot('M2_3_Pause_valid_after');

// 2.4 delete — valid (the blocked case is captured later on a test reward)
await b.go('admin/promos.php', 1800); await b.js(`document.getElementById('promo-show-paused') && (document.getElementById('promo-show-paused').checked = true, document.getElementById('promo-show-paused').dispatchEvent(new Event('change')))`);
await b.wait(600); await act('RPTTEST10', 'delete'); await b.wait(700); await b.shot('M2_4_Delete_valid_confirm');
await b.click('Delete permanently', 'button', 1500); await b.shot('M2_4_Delete_valid_after');
await b.close();
