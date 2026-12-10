import { open } from './sh.mjs';
const setVal = async (b, text) => { await b.js(`(()=>{const i=__h.scope().querySelector('input:not([type=hidden]),textarea'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event('input',{bubbles:true})); return 1})()`); };
const stage = process.argv[2];
if (stage === 'admin') {
	const b = await open(1366, 820, 9349);
	// M7.2 customer search (public)
	await b.go('customer/home.php', 2500); await b.shot('M7_2_Home_valid');
	await b.js(`(()=>{const q=document.getElementById('cafe-q'); q.value='latte'; q.dispatchEvent(new Event('input',{bubbles:true})); return 1})()`); await b.wait(1200); await b.shot('M7_2_Home_search_valid');
	await b.js(`(()=>{const q=document.getElementById('cafe-q'); q.value='zzzzqq'; q.dispatchEvent(new Event('input',{bubbles:true})); return 1})()`); await b.wait(1200); await b.shot('M7_2_Home_search_no_match');
	await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
	// M2.4 blocked delete of a redeemed reward
	await b.go('admin/promos.php', 2500);
	await b.js(`(()=>{const c=document.querySelector('[data-id="30"]'); c.scrollIntoView({block:'center'}); c.querySelector('[data-act=delete]').click(); return 1})()`); await b.wait(800);
	await b.shot('M2_4_Delete_blocked_confirm');
	await b.click('Delete permanently', '', 1500); await b.shot('M2_4_Delete_invalid_after');
	// M7.4 delete dish
	await b.go('admin/restaurants.php', 2500); await b.js(`document.querySelector('#cafe-list [data-id="1"]').click()`); await b.wait(1500);
	const row = `[...document.querySelectorAll('tr[data-food]')].find((r)=>r.innerText.includes('Report Test Latte'))`;
	await b.js(`${row}.scrollIntoView({block:'center'}); ${row}.querySelector('[data-act="delete-food"]').click()`); await b.wait(800);
	await b.shot('M7_4_Delete_confirm');
	await b.click('Cancel', '', 900); await b.shot('M7_4_Delete_cancel_after');
	await b.js(`${row}.querySelector('[data-act="delete-food"]').click()`); await b.wait(800);
	await b.click('Delete dish', '', 1800); await b.shot('M7_4_Delete_valid_after');
	await b.close();
}
if (stage === 'deactivate') {
	const b = await open(1366, 820, 9350);
	await b.loginCustomer('report_tester', 'Report1234');
	await b.go('customer/dashboard.php', 3000);
	await b.js(`(()=>{const t=document.getElementById('deactivate-toggle'); t.scrollIntoView({block:'center'}); t.click(); return 1})()`); await b.wait(900);
	await setVal(b, 'WrongPass1'); await b.shot('M1_4_Deactivate_invalid_input');
	await b.click('Deactivate', '', 1500); await b.shot('M1_4_Deactivate_invalid_after');
	await b.js(`document.getElementById('deactivate-toggle').click()`); await b.wait(900);
	await setVal(b, 'Report1234'); await b.shot('M1_4_Deactivate_valid_input');
	await b.click('Deactivate', '', 800); await b.shot('M1_4_Deactivate_valid_after', { wait: 0 });
	await b.wait(2500); await b.shot('M1_4_Deactivate_redirect');
	await b.go('auth/login.php', 1500); await b.fill({ identity: 'report_tester', password: 'Report1234' }); await b.submit('', 2000);
	await b.shot('M1_4_Login_deactivated');
	await b.close();
}
