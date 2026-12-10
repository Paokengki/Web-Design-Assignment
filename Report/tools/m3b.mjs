import { open } from './sh.mjs';
const b = await open(1366, 820);
await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
await b.go('admin/members.php', 2000); await b.fill({ q: 'report_tester' }); await b.js(`document.getElementById('member-filters').requestSubmit()`); await b.wait(1500);
await b.js(`[...document.querySelectorAll('tr')].find((e) => e.innerText.includes('report_tester')).querySelector('[data-menu-trigger]').click()`); await b.wait(500);
await b.click('Lift suspension', '', 1800); await b.shot('M3_4_Member_reactivate_after');
await b.close();
