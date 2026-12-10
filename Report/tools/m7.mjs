import { open } from './sh.mjs';
const IMG = 'C:/Users/User/AppData/Local/Temp/claude/c74f433d7ae12d1e/0dd12812-caaa-4ada-8aae-5f9a3b821b3a/scratchpad/test_latte.jpg';
const b = await open(1366, 820);
async function upload() {
	const { root } = await b.p.send('DOM.getDocument', { depth: -1 });
	const { nodeId } = await b.p.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#food-form input[type=file]' });
	await b.p.send('DOM.setFileInputFiles', { nodeId, files: [IMG] });
	await b.wait(600);
}
const openCafe = async () => { await b.js(`document.querySelector('#cafe-list [data-id="1"]').click()`); await b.wait(1500); };
await b.loginStaff('report.superadmin@cafedash.test', 'Report@1234');
await b.go('admin/restaurants.php', 2500); await openCafe();
// 7.2 browse menu (admin)
if (process.argv[2] !== 'add') { await b.shot('M7_2_Admin_menu_valid');
await b.js(`document.querySelector('[data-food-filter]').value='latte'; document.querySelector('[data-food-filter]').dispatchEvent(new Event('input',{bubbles:true}))`); await b.wait(600);
await b.shot('M7_2_Admin_filter_valid');
await b.js(`document.querySelector('[data-food-filter]').value='zzzz'; document.querySelector('[data-food-filter]').dispatchEvent(new Event('input',{bubbles:true}))`); await b.wait(600);
await b.shot('M7_2_Admin_filter_no_match');
}
await openCafe();
// 7.1 add dish
await b.js(`document.querySelector('[data-act="add-food"]').click()`); await b.wait(900);
await b.shot('M7_1_Add_before');
await b.fill({ Name: '', amount: '0', detail: '' }); await b.shot('M7_1_Add_invalid_input');
await b.submit('#food-form', 1500); await b.shot('M7_1_Add_invalid_after');
await b.fill({ Name: '95 Cafe bandung Latte', Food_type: 'Beverage', amount: '9.90', detail: 'Duplicate name test' }); await upload();
await b.submit('#food-form', 1500); await b.shot('M7_1_Add_duplicate_after');
await b.js(`CD.clearErrors(document.getElementById('food-form'))`);
await b.fill({ Name: 'Report Test Latte', amount: '9.90', detail: 'Rose syrup latte with oat milk (report test dish).' });
await b.shot('M7_1_Add_valid_input');
await b.submit('#food-form', 2000); await b.shot('M7_1_Add_valid_after');
// 7.3 edit + sold out
const row = `[...document.querySelectorAll('tr[data-food]')].find((r)=>r.innerText.includes('Report Test Latte'))`;
await b.js(`${row}.scrollIntoView({block:'center'}); ${row}.querySelector('[data-act="edit-food"]').click()`); await b.wait(900);
await b.fill({ amount: '-5' }); await b.shot('M7_3_Edit_invalid_input');
await b.submit('#food-form', 1500); await b.shot('M7_3_Edit_invalid_after');
await b.js(`CD.clearErrors(document.getElementById('food-form'))`);
await b.fill({ amount: '10.50', Is_available: '0' }); await b.shot('M7_3_Edit_valid_input');
await b.submit('#food-form', 2000); await b.js(`${row}.scrollIntoView({block:'center'})`); await b.shot('M7_3_Edit_valid_after');
// customer view of sold-out dish
await b.go('customer/cafe.php?id=1', 2500);
await b.js(`[...document.querySelectorAll('[data-dish], article, .dish')].find((e)=>e.innerText.includes('Report Test Latte'))?.scrollIntoView({block:'center'})`); await b.wait(500);
await b.shot('M7_3_Customer_sold_out');
// home search (7.2 customer)
if (process.argv[2] !== 'add') { await b.go('index.php', 2500); await b.shot('M7_2_Home_valid'); }
console.log(await b.js(`[...document.querySelectorAll('input')].map(i=>i.name+'|'+i.id+'|'+i.type).join(', ')`));
await b.close();
