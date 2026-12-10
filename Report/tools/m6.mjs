import { open } from './sh.mjs';
const PID = process.argv[2] || '41';
const stage = process.argv[3] || 'kitchen';
const login = async (b, page, email) => { await b.go(page, 1500); await b.fill({ email, password: 'Report@1234' }); await b.submit('', 2500); };
const confirmInput = async (b, text) => { await b.js(`(()=>{const i=__h.scope().querySelector('input:not([type=hidden]),textarea'); Object.getOwnPropertyDescriptor(i.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event('input',{bubbles:true})); return 1})()`); };
const card = (sel) => `[...document.querySelectorAll('${sel}')].find((b)=>b.dataset.payment==='${PID}')`;
if (stage === 'kitchen') {
	const b = await open(1366, 820, 9341);
	await login(b, 'tracking/kitchen/login.php', 'report.courier@cafedash.test');
	await b.wait(2000);
	// cancel invalid (short reason)
	await b.js(`${card('[data-cancel-ticket]')}.click()`); await b.wait(800);
	await confirmInput(b, 'no'); await b.shot('M6_3_Cancel_invalid_input');
	await b.click('Cancel ticket', '', 1500); await b.shot('M6_3_Cancel_invalid_after');
	// advance statuses
	for (const [st, name] of [['Accepted', 'M6_2_Accept_valid_after'], ['Preparing', 'M6_2_Preparing_valid_after'], ['Ready for Pickup', 'M6_2_Ready_valid_after']]) {
		await b.js(`[...document.querySelectorAll('[data-update]')].find((x)=>x.dataset.payment==='${PID}' && x.dataset.status===${JSON.stringify(st)}).click()`); await b.wait(1800);
		await b.shot(name);
	}
	await b.close();
}
if (stage === 'cancel') { // kitchen cancels a second order with a valid reason (refund)
	const b = await open(1366, 820, 9341);
	await login(b, 'tracking/kitchen/login.php', 'report.courier@cafedash.test');
	await b.wait(2000); await b.shot('M6_1_Queue_valid');
	await b.js(`${card('[data-cancel-ticket]')}.click()`); await b.wait(800);
	await confirmInput(b, 'Out of fresh milk today'); await b.shot('M6_3_Cancel_valid_input');
	await b.click('Cancel ticket', '', 2500); await b.shot('M6_3_Cancel_valid_after');
	await b.close();
}
