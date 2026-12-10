// Module 3 screenshots: staff & members (temporary Super Admin test account).
import { open } from './sh.mjs';
const b = await open(1366, 820);
const rowMenu = (name) => b.js(`(() => { const tr = [...document.querySelectorAll('tr, .row, [data-id]')].find((e) => e.innerText.includes(${JSON.stringify(name)}) && e.querySelector('[data-menu-trigger]')); if (!tr) return 'no row'; tr.scrollIntoView({block:'center'}); tr.querySelector('[data-menu-trigger]').click(); return 'ok'; })()`).then(async (r) => { if (r !== 'ok') console.log('  rowMenu', name, r); await b.wait(500); });
const search = async (form, q) => { await b.fill({ q }); await b.js(`(() => { const f = document.getElementById(${JSON.stringify(form)}); f && f.requestSubmit && (f.noValidate = true, f.requestSubmit()); })()`); await b.wait(1500); };
const newStaff = async () => { await b.go('admin/staff.php', 1800); await b.js(`document.querySelector('[data-staff-new]').click()`); await b.wait(700); };

await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
// 3.2 view & search
await b.go('admin/staff.php', 2000); await b.shot('M3_2_Staff_list_valid');
await search('staff-filters', 'Kitchen'); await b.shot('M3_2_Staff_search_valid');
await search('staff-filters', 'zzzzqq'); await b.shot('M3_2_Staff_search_no_match');

// 3.1 create — invalid, duplicate, valid (generated password)
await newStaff(); await b.shot('M3_1_Create_before');
await b.fill({ Name: '', Email: 'not-email', Phone: 'abc', Role: 'Courier', Password: 'abc' }); await b.shot('M3_1_Create_invalid_input');
await b.submit('#staff-form'); await b.shot('M3_1_Create_invalid_after');
await newStaff(); await b.fill({ Name: 'Report Courier', Email: 'aina.manager@cafedash.com', Phone: '012-1112222', Role: 'Courier', Plate_number: 'RPT 1234', Password: '' }); await b.submit('#staff-form'); await b.shot('M3_1_Create_duplicate_after');
await newStaff(); await b.fill({ Name: 'Report Courier', Email: 'report.courier@cafedash.test', Phone: '012-1112222', Role: 'Courier', Plate_number: 'RPT 1234', Password: '' }); await b.shot('M3_1_Create_valid_input');
await b.submit('#staff-form', 2000); await b.shot('M3_1_Create_valid_after');

// 3.3 update details, role, reset password
await b.go('admin/staff.php', 1800); await search('staff-filters', 'Report'); await b.shot('M3_3_Protected_rows');
await rowMenu('Report Courier'); await b.shot('M3_3_Row_menu');
await b.click('Edit details'); await b.fill({ Email: 'bad', Phone: '1' }); await b.submit('#staff-form'); await b.shot('M3_3_Edit_invalid_after');
await b.fill({ Email: 'report.courier@cafedash.test', Phone: '012-9998888' }); await b.submit('#staff-form', 1800); await b.shot('M3_3_Edit_valid_after');
await rowMenu('Report Courier'); await b.click('Make Kitchen Staff', '', 1500); await b.shot('M3_3_Role_valid_after');
await rowMenu('Report Courier'); await b.click('Reset password'); await b.shot('M3_3_Reset_confirm');
await b.click('Reset password', 'button', 1800); await b.shot('M3_3_Reset_valid_after');

// 3.4 suspend staff
await b.go('admin/staff.php', 1800); await search('staff-filters', 'Report');
await rowMenu('Report Courier'); await b.click('Suspend access'); await b.shot('M3_4_Suspend_confirm');
await b.click('Suspend', 'button', 1800); await b.shot('M3_4_Suspend_valid_after');

// 3.2 / 3.4 members
await b.go('admin/members.php', 2000); await b.shot('M3_2_Members_valid');
await search('member-filters', 'report_tester'); await b.shot('M3_2_Members_search_valid');
await rowMenu('report_tester'); await b.click('Suspend'); await b.shot('M3_4_Member_suspend_confirm');
await b.click('Suspend', 'button', 1800); await b.shot('M3_4_Member_suspend_after');
await rowMenu('report_tester'); await b.click('Reactivate', '', 1800); await b.shot('M3_4_Member_reactivate_after');
await b.close();

// 3.2 invalid: a Manager cannot open Staff & roles
const m = await open(1366, 820, 9341);
await m.loginStaff('aina.manager@cafedash.com', 'Staff@1234'); await m.go('admin/staff.php', 1500); await m.shot('M3_2_Staff_access_denied');
await m.close();
