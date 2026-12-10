import { open } from './sh.mjs';
const PID = process.argv[2] || '41';
const stage = process.argv[3] || 'manager';
const setVal = async (b, text) => { await b.js(`(()=>{const i=__h.scope().querySelector('input:not([type=hidden]),textarea'); Object.getOwnPropertyDescriptor(i.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event('input',{bubbles:true})); return 1})()`); };
const btn = (sel) => `[...document.querySelectorAll('${sel}')].find((x)=>x.dataset.payment==='${PID}')`;
const tab = async (b, t) => { await b.js(`document.querySelector('.manager-tab[data-tab="${t}"]').click()`); await b.wait(1800); };
const pick = async (b) => { await b.js(`document.querySelector('[data-courier="307"]').scrollIntoView({block:'center'})`); await b.wait(300); };
if (stage === 'manager') {
	const b = await open(1366, 820, 9342);
	await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
	await b.go('tracking/manager/deliveries.php', 2500);
	await b.shot('M5_2_Ready_list_valid');
	await b.js(`${btn('[data-assign]')}.click()`); await b.wait(1500); await pick(b);
	await b.shot('M5_1_Assign_modal');
	await b.js(`document.querySelector('[data-courier="307"]').click()`); await b.wait(1800);
	await b.shot('M5_1_Assign_valid_after');
	await tab(b, 'active'); await b.shot('M5_2_Active_valid');
	await b.js(`${btn('[data-unassign]')}.click()`); await b.wait(800);
	await setVal(b, 'x'); await b.shot('M5_4_Remove_invalid_input');
	await b.click('Remove courier', '', 1500); await b.shot('M5_4_Remove_invalid_after');
	await b.js(`${btn('[data-unassign]')}.click()`); await b.wait(800);
	await setVal(b, 'Driver unavailable today'); await b.shot('M5_4_Remove_valid_input');
	await b.click('Remove courier', '', 1800); await b.shot('M5_4_Remove_valid_after');
	await tab(b, 'ready');
	await b.js(`${btn('[data-assign]')}.click()`); await b.wait(1500);
	await b.js(`document.querySelector('[data-courier="307"]').click()`); await b.wait(1800);
	await tab(b, 'active');
	await b.js(`${btn('[data-reassign]')}.click()`); await b.wait(800);
	await setVal(b, 'Driver swapped shift'); await b.shot('M5_4_Reassign_input');
	await b.click('Remove & pick new courier', '', 2200); await pick(b); await b.shot('M5_4_Reassign_pick');
	await b.js(`document.querySelector('[data-courier="307"]').click()`); await b.wait(1800);
	await tab(b, 'active'); await b.shot('M5_4_Reassign_valid_after');
	await b.close();
}
if (stage === 'modal') {
	const b = await open(1366, 820, 9342);
	await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
	await b.go('tracking/manager/deliveries.php', 2500);
	await b.js(`${btn('[data-assign]')}.click()`); await b.wait(1500); await pick(b);
	await b.shot('M5_1_Assign_modal');
	await b.close();
}
if (stage === 'courier') {
	const b = await open(1366, 820, 9343);
	await b.p.send('Browser.grantPermissions', { permissions: ['geolocation'], origin: 'http://127.0.0.1:8765' }).catch((e) => console.log('perm', e.message));
	await b.p.send('Emulation.setGeolocationOverride', { latitude: 3.2010, longitude: 101.7180, accuracy: 20 });
	await b.go('tracking/courier/login.php', 1500); await b.fill({ email: 'report.driver@cafedash.test', password: 'Report@1234' }); await b.submit('', 3000);
	await b.shot('M5_3_Courier_list_valid');
	await b.js(`[...document.querySelectorAll('[data-update]')].find((x)=>x.dataset.payment==='${PID}' && x.dataset.status==='Out for Delivery').click()`); await b.wait(2500);
	await b.shot('M5_3_Out_for_delivery_after');
	await b.close();
}
if (stage === 'gps') {
	const b = await open(1366, 820, 9343);
	await b.p.send('Browser.grantPermissions', { permissions: ['geolocation'], origin: 'http://127.0.0.1:8765' }).catch((e) => console.log('perm', e.message));
	await b.p.send('Emulation.setGeolocationOverride', { latitude: 3.2010, longitude: 101.7180, accuracy: 20 });
	await b.go('tracking/courier/login.php', 1500); await b.fill({ email: 'report.driver@cafedash.test', password: 'Report@1234' }); await b.submit('', 3000);
	await b.click('Start GPS', '', 6000);
	await b.shot('M5_3_GPS_on_valid');
	await b.close();
}
if (stage === 'deliver') {
	const b = await open(1366, 820, 9343);
	await b.p.send('Browser.grantPermissions', { permissions: ['geolocation'], origin: 'http://127.0.0.1:8765' }).catch(() => {});
	await b.p.send('Emulation.setGeolocationOverride', { latitude: 3.2005, longitude: 101.7175, accuracy: 20 });
	await b.go('tracking/courier/login.php', 1500); await b.fill({ email: 'report.driver@cafedash.test', password: 'Report@1234' }); await b.submit('', 3000);
	await b.js(`[...document.querySelectorAll('[data-update]')].find((x)=>x.dataset.payment==='${PID}' && x.dataset.status==='Delivered').click()`); await b.wait(2500);
	await b.shot('M5_3_Delivered_after');
	await b.close();
}
if (stage === 'track' || stage === 'complete') {
	const b = await open(1366, 820, 9344);
	await b.loginCustomer('report_tester', 'Report1234');
	await b.go('tracking/customer/track.php?id=' + PID, 6000);
	if (stage === 'track') { await b.shot('M5_5_Live_tracking_valid'); await b.shot('M5_5_Live_tracking_full', { full: true }); }
	else {
		await b.shot('M5_5_Delivered_tracking');
		await b.js(`document.querySelector('[data-act="complete"]').click()`); await b.wait(1200);
		await b.shot('M5_5_Complete_confirm');
		await b.click('Complete', '.cd-confirm button, [role=dialog] button, dialog button', 2500);
		await b.shot('M5_5_Complete_after');
	}
	await b.close();
}
