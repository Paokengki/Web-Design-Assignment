// Module 1 screenshots: register, view profile, update profile & address (deactivate and redeem run later).
import { open } from './sh.mjs';
const b = await open();
const U = { username: 'report_tester', email: 'report.tester@example.com', phone: '012-3456789', password: 'Report1234', confirm: 'Report1234' };

// 1.1 Register — invalid then valid
await b.go('auth/register.php'); await b.shot('M1_1_Register_before');
await b.fill({ username: 'a!', email: 'not-an-email', phone: 'abc', password: 'short', confirm: 'different' });
await b.shot('M1_1_Register_invalid_input');
await b.submit(); await b.shot('M1_1_Register_invalid_after');
await b.go('auth/register.php'); await b.fill({ ...U, username: 'pao' }); await b.submit(); await b.shot('M1_1_Register_duplicate_after');
await b.go('auth/register.php'); await b.fill(U); await b.shot('M1_1_Register_valid_input');
await b.submit('', 2500); await b.shot('M1_1_Register_valid_after');

// 1.2 View profile & points
await b.go('customer/dashboard.php', 2000); await b.shot('M1_2_Profile_valid', { full: true });

// 1.3 Update contact details — invalid then valid
await b.click('Edit'); await b.fill({ User_Name: 'x', Email: 'bad@', Contain_number: '12' }); await b.shot('M1_3_Contact_invalid_input');
await b.submit('#contact-form'); await b.shot('M1_3_Contact_invalid_after');
await b.fill({ User_Name: 'report_tester', Email: 'report.tester@example.com', Contain_number: '012-3456789' });
await b.fill({ Contain_number: '012-7654321' }); await b.shot('M1_3_Contact_valid_input');
await b.submit('#contact-form'); await b.shot('M1_3_Contact_valid_after');

// 1.3 Add address — invalid then valid
await b.go('customer/dashboard.php', 1500); await b.click('+ Add address');
await b.fill({ Recipient: '', Phone: '1', Postcode: '531', Line1: '', City: '' }); await b.shot('M1_3_Address_invalid_input');
await b.submit('#address-form'); await b.shot('M1_3_Address_invalid_after');
await b.fill({ Label: 'Home', Recipient: 'Report Tester', Phone: '012-3456789', Postcode: '53300', Line1: '77, Jalan Genting Kelang', City: 'Setapak', State: 'Kuala Lumpur', Is_default: true });
await b.shot('M1_3_Address_valid_input');
await b.submit('#address-form', 2500); await b.scrollTo('#address-grid'); await b.shot('M1_3_Address_valid_after');

// 1.2 invalid: signed-out visitor opens the profile
await b.logout(); await b.go('customer/dashboard.php', 1500); await b.shot('M1_2_Profile_signed_out');
await b.close();
