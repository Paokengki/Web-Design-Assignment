import { open } from './sh.mjs';
const stage = process.argv[2];
const PID = '41';
if (stage === 'customer') {
	const b = await open(1366, 820, 9345);
	await b.loginCustomer('report_tester', 'Report1234');
	if (process.argv[3] !== 'skip') {
	// M1.5 redeem valid
	await b.go('customer/dashboard.php', 3000);
	await b.scrollTo('.reward[data-id="30"]'); await b.shot('M1_5_Redeem_before');
	await b.js(`document.querySelector('.reward[data-id="30"] [data-redeem]').click()`); await b.wait(900);
	await b.shot('M1_5_Redeem_confirm');
	await b.click('Spend 50 pts', '', 2200); await b.shot('M1_5_Redeem_valid_after');
	await b.js(`[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='My vouchers')?.click()`); await b.wait(900);
	await b.shot('M1_5_My_vouchers');
	}
	// M8.5 rating before
	await b.go('customer/cafe.php?id=1', 2500); await b.shot('M8_5_Rating_before');
	// M8.1 submit review
	await b.go('customer/reviews.php', 2500); await b.shot('M8_1_To_review_before');
	await b.js(`document.querySelector('[data-pay="${PID}"] [data-rate]').click()`); await b.wait(900);
	await b.fill({ Comment: 'bad' }); await b.shot('M8_1_Submit_invalid_input');
	await b.submit('#review-form', 1500); await b.shot('M8_1_Submit_invalid_after');
	await b.js(`CD.clearErrors(document.getElementById('review-form')); document.querySelector('label[for=star5]').click()`);
	await b.fill({ Comment: 'Lovely rose latte, still cold when it arrived and the packaging was neat. Will order again!' });
	await b.shot('M8_1_Submit_valid_input');
	await b.submit('#review-form', 2000); await b.shot('M8_1_Submit_valid_after');
	// M8.2 view my reviews
	await b.js(`document.querySelector('[data-tab="mine"]').click()`); await b.wait(1000); await b.shot('M8_2_My_reviews_valid');
	// M8.3 edit
	await b.js(`[...document.querySelectorAll('[data-review]')][0].querySelector('[data-edit]').click()`); await b.wait(900);
	await b.fill({ Comment: 'short' }); await b.submit('#review-form', 1500); await b.shot('M8_3_Edit_invalid_after');
	await b.js(`CD.clearErrors(document.getElementById('review-form')); document.querySelector('label[for=star4]').click()`);
	await b.fill({ Comment: 'Lovely rose latte and neat packaging, but the delivery took a little longer than the estimate.' });
	await b.shot('M8_3_Edit_valid_input');
	await b.submit('#review-form', 2000); await b.shot('M8_3_Edit_valid_after');
	await b.go('customer/cafe.php?id=1', 2500); await b.shot('M8_5_Rating_after');
	await b.close();
}
if (stage === 'admin') {
	const row = `[...document.querySelectorAll('#rv-table tr[data-id]')].find(r=>r.innerText.includes('report'))`;
	const b = await open(1366, 820, 9346);
	await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
	await b.go('admin/reviews.php', 2500);
	if (process.argv[3] !== 'hide') { await b.shot('M8_4_Admin_reviews_valid');
	await b.fill({ q: 'report_tester' }); await b.wait(1500); await b.shot('M8_4_Admin_search_valid');
	await b.js(`${row}.querySelector('[data-menu-trigger]').click()`); await b.wait(500); await b.shot('M8_4_Row_menu');
	await b.click('Reply to customer', '', 900);
	await b.fill({ Admin_reply: '' }); await b.submit('#reply-form', 1500); await b.shot('M8_4_Reply_invalid_after');
	await b.js(`CD.clearErrors(document.getElementById('reply-form'))`);
	await b.fill({ Admin_reply: 'Thanks for the feedback! We have asked the café to pack faster during peak hours.', Issue_status: 'Investigating' });
	await b.shot('M8_4_Reply_valid_input');
	await b.submit('#reply-form', 2000); await b.shot('M8_4_Reply_valid_after');
	} else { await b.fill({ q: 'report_tester' }); await b.wait(1500); }
	await b.js(`${row}.querySelector('[data-menu-trigger]').click()`); await b.wait(500);
	await b.click('Hide review', '', 900); await b.shot('M8_4_Hide_confirm');
	await b.click('Hide', '', 2000); await b.shot('M8_4_Hide_valid_after');
	await b.go('customer/cafe.php?id=1', 2500); await b.shot('M8_5_Rating_after_hide');
	await b.go('admin/reviews.php', 2500); await b.fill({ q: 'report_tester' }); await b.wait(1500);
	await b.js(`${row}.querySelector('[data-menu-trigger]').click()`); await b.wait(500);
	await b.click('Restore review', '', 2000); await b.shot('M8_4_Restore_valid_after');
	await b.close();
}
