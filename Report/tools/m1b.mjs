import { open } from './sh.mjs';
const b = await open();
await b.loginCustomer('report_tester', 'Report1234');
await b.go('customer/dashboard.php', 1500); await b.click('Edit');
await b.fill({ Contain_number: '012-7654321' }); await b.shot('M1_3_Contact_valid_input');
await b.go('customer/dashboard.php', 1500); await b.click('+ Add address');
await b.fill({ Label: 'Home', Recipient: 'Report Tester', Phone: '012-3456789', Postcode: '53300', Line1: '77, Jalan Genting Kelang', City: 'Setapak', State: 'Kuala Lumpur', Is_default: true });
await b.shot('M1_3_Address_valid_input');
await b.close();
