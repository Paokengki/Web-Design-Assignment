import { open } from './sh.mjs';
const stage = process.argv[2];
if (stage === 'customer') {
	const b = await open(1366, 820, 9347);
	await b.loginCustomer('report_tester', 'Report1234');
	await b.go('customer/orders.php', 2500); await b.shot('M9_2_Orders_valid');
	await b.fill({ q: '41' }); await b.wait(600); await b.shot('M9_2_Search_valid');
	await b.fill({ q: 'zzzz' }); await b.wait(600); await b.shot('M9_2_Search_no_match');
	await b.fill({ q: '', from: '2026-12-31', to: '2026-12-01' }); await b.wait(600); await b.shot('M9_2_Date_invalid_after');
	await b.go('customer/order_success.php?id=41', 2500); await b.shot('M9_1_Receipt_valid_full', { full: true });
	await b.close();
}
if (stage === 'admin') {
	const b = await open(1366, 820, 9348);
	await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
	const row = (id) => `document.querySelector('#bill-table tr[data-id="${id}"]')`;
	const menu = async (id, label) => { await b.js(`${row(id)}.querySelector('[data-menu-trigger]').click()`); await b.wait(500); if (label) await b.click(label, '', 1200); };
	await b.go('admin/bills.php', 2500); await b.shot('M9_2_Bills_valid');
	await b.fill({ q: 'report' }); await b.wait(1500); await b.shot('M9_2_Bills_search_valid');
	await b.fill({ q: '', from: '2026-12-31', to: '2026-12-01' }); await b.wait(1500); await b.shot('M9_2_Bills_date_invalid_after');
	await b.go('admin/bills.php', 2500); await b.fill({ q: 'report' }); await b.wait(1500);
	await menu(41); await b.shot('M9_3_Row_menu');
	await b.click('View receipt', '', 1500); await b.shot('M9_1_Admin_receipt_valid');
	await b.go('admin/bills.php', 2500); await b.fill({ q: 'report' }); await b.wait(1500);
	await menu(41, 'Edit note / re-issue receipt');
	await b.fill({ Billing_note: 'ab' }); await b.submit('#note-form', 1500); await b.shot('M9_3_Note_invalid_after');
	await b.js(`CD.clearErrors(document.getElementById('note-form'))`);
	await b.fill({ Billing_note: 'Customer asked for the company name on the receipt', Reissue: true }); await b.shot('M9_3_Note_valid_input');
	await b.submit('#note-form', 2000); await b.shot('M9_3_Note_valid_after');
	await menu(41, 'Archive bill'); await b.shot('M9_4_Archive_paid_confirm');
	await b.click('Archive', '', 1800); await b.shot('M9_4_Archive_invalid_after');
	await menu(43, 'Archive bill'); await b.shot('M9_4_Archive_valid_confirm');
	await b.click('Archive', '', 1800); await b.shot('M9_4_Archive_valid_after');
	await b.fill({ archived: '1' }); await b.wait(1500); await b.shot('M9_4_Archived_list');
	await menu(43, 'Restore bill'); await b.wait(500); await b.shot('M9_4_Restore_valid_after');
	await b.close();
}
