# -*- coding: utf-8 -*-
"""Processes of Modules 1-3 (Chong Meng Wei): activity diagram explanation + test cases with screenshots."""


def S(file, label, expl):
    return (file, label, expl)


def T(kind, scenario, data, expected, shots, actual=None):
    return dict(kind=kind, scenario=scenario, data=data, expected=expected, shots=shots, actual=actual or expected)


P1 = [
    dict(id='1.1', name='Register Customer Account', crud='Create', ad='AD_M1_1_Register_Customer_Account',
         fr='The system shall let a visitor create a customer account with a unique username and e-mail, an optional phone number and a password.',
         desc=['The customer opens the Sign Up page, fills in username, e-mail, phone, password and confirm password, and clicks Create account. '
               'The system first validates every field: the username must be 3–30 letters, numbers, dots or underscores, the e-mail must be a valid '
               'address, the phone (if given) must be 9–20 digits, the password must have at least 8 characters with a letter and a number, and the '
               'two passwords must match. If any rule fails, the message is shown under the field and the flow loops back to the form.',
               'When the form is valid the system looks up the username and e-mail in the User table. If either is already used, it shows '
               '“That username is taken” or “That email already has an account” and the customer corrects the form. Otherwise the password is hashed, '
               'the new User row is inserted, the customer is signed in automatically and the welcome dashboard opens, which ends the activity.'],
         tests=[
             T('Invalid', 'All fields break a rule', 'Username: a!\nEmail: not-an-email\nPhone: abc\nPassword: short\nConfirm: different',
               'Account not created. Messages: “3–30 letters, numbers, dots or underscores.”, “Enter a valid email address.”, “Enter a valid phone number.”, '
               '“Password must be at least 8 characters.”, “Passwords do not match.”',
               [S('M1_1_Register_before', 'Sign Up page before input', 'The empty Sign Up form with username, e-mail, phone, password and confirm password fields.'),
                S('M1_1_Register_invalid_input', 'Invalid registration data entered', 'Invalid data typed in every field before clicking Create account.'),
                S('M1_1_Register_invalid_after', 'Field errors after submitting', 'The account is not created. Each invalid field is outlined in red with its own message underneath.')]),
             T('Invalid', 'Username already used', 'Username: pao (existing account)\nOther fields valid',
               'Account not created. Message: “That username is taken.”',
               [S('M1_1_Register_duplicate_after', 'Duplicate username rejected', 'The username “pao” already belongs to another customer, so the form shows “That username is taken.”')]),
             T('Valid', 'New customer with valid details', 'Username: report_tester\nEmail: report.tester@example.com\nPhone: 012-3456789\nPassword / Confirm: Report1234',
               'Account created, customer signed in, dashboard shows “Account created …” welcome message.',
               [S('M1_1_Register_valid_input', 'Valid registration data entered', 'All fields contain valid data and the two passwords match.'),
                S('M1_1_Register_valid_after', 'Account created and signed in', 'The new customer is signed in and taken to the dashboard with a success message.')]),
         ]),
    dict(id='1.2', name='View Profile, Addresses & Points', crud='Retrieve', ad='AD_M1_2_View_Profile_and_Points',
         fr='The system shall show a signed-in customer their account details, saved addresses, points balance and loyalty tier.',
         desc=['When the customer opens My Profile (the dashboard), the system first checks that the customer is signed in; a guest is redirected to the '
               'Login page and the activity ends. For a signed-in customer the system loads the account details from User and the saved addresses from '
               'User_Address.',
               'It then adds up the points earned from completed orders (1 point for every RM1 paid), subtracts the points spent on reward vouchers, and '
               'works out the loyalty tier (Bronze 0, Silver 200, Gold 500, Platinum 1000 lifetime points) and the progress to the next tier. The profile, '
               'addresses, balance and tier are displayed and the customer reads the summary.'],
         tests=[
             T('Valid', 'Signed-in customer opens My Profile', 'Signed in as report_tester',
               'Dashboard shows username, e-mail, phone, addresses, points (0), tier (Bronze) and recent orders.',
               [S('M1_2_Profile_valid', 'My Profile dashboard', 'The full dashboard: points card, contact information, delivery addresses, rewards and recent orders.')]),
             T('Invalid', 'Guest opens My Profile', 'Not signed in; open customer/dashboard.php',
               'Profile not shown; redirected to the Sign in page.',
               [S('M1_2_Profile_signed_out', 'Guest redirected to Sign in', 'Without a session the dashboard cannot be opened and the Sign in page is shown instead.')]),
         ]),
    dict(id='1.3', name='Update Profile & Delivery Addresses', crud='Update', ad='AD_M1_3_Update_Profile_and_Addresses',
         fr='The system shall let a customer update their username, e-mail and phone and add or edit up to 10 delivery addresses.',
         desc=['From My Profile the customer decides what to change. For contact details, the customer edits username, e-mail or phone and clicks Save; '
               'the system validates the fields and checks that the username and e-mail are not used by another account. Valid data updates the User row; '
               'otherwise the invalid fields are highlighted and the customer tries again.',
               'For an address, the system first checks the address limit (10). If the customer is adding a new address and already has 10, the message '
               '“You can save up to 10 addresses” is shown. Otherwise label, recipient, phone, street, city, 5-digit postcode and state are validated, and the '
               'User_Address row is inserted or updated. In both branches a success message is shown and the refreshed profile is displayed.'],
         tests=[
             T('Invalid', 'Invalid contact details', 'Username: x\nEmail: bad@\nPhone: 12',
               'Not saved. “3–30 letters, numbers, dots or underscores.”, “Enter a valid email address.”, “Enter a valid phone number.”',
               [S('M1_3_Contact_invalid_input', 'Invalid contact details entered', 'The Edit contact info dialog with a one-letter username, an incomplete e-mail and a short phone number.'),
                S('M1_3_Contact_invalid_after', 'Contact errors shown', 'The dialog stays open and each field shows its validation message.')]),
             T('Valid', 'Change phone number', 'Username: report_tester\nEmail: report.tester@example.com\nPhone: 012-7654321',
               'Saved. Toast “Contact info saved”; the new phone number is shown.',
               [S('M1_3_Contact_valid_input', 'Valid contact details entered', 'A valid new phone number is entered.'),
                S('M1_3_Contact_valid_after', 'Contact info saved', 'The dialog closes, the toast confirms the save and the contact card shows the new number.')]),
             T('Invalid', 'Invalid address', 'Recipient: (empty)\nPhone: 1\nPostcode: 531\nStreet: (empty)\nCity: (empty)',
               'Not saved. “Who is receiving the order?”, “Enter a valid phone number.”, “Malaysian postcodes have 5 digits.”, “Enter the street address.”, “Enter a city.”',
               [S('M1_3_Address_invalid_input', 'Invalid address entered', 'The Add address dialog with missing and badly formatted fields.'),
                S('M1_3_Address_invalid_after', 'Address errors shown', 'Every invalid field is highlighted with a message and nothing is saved.')]),
             T('Valid', 'Add a home address', 'Label: Home; Recipient: Report Tester; Phone: 012-3456789\n77, Jalan Genting Kelang, Setapak, 53300, Kuala Lumpur; Default: yes',
               'Saved. Toast “Address added”; the address card appears as the default address.',
               [S('M1_3_Address_valid_input', 'Valid address entered', 'All address fields are complete and the postcode has 5 digits.'),
                S('M1_3_Address_valid_after', 'Address added', 'The new address appears in the Delivery addresses section marked as Default.')]),
         ]),
    dict(id='1.4', name='Deactivate Account', crud='Delete', ad='AD_M1_4_Deactivate_Account',
         fr='The system shall let a customer deactivate (soft-delete) their own account after confirming with their password.',
         desc=['The customer switches on Deactivate account in My Profile and types the current password into the confirmation box. If the customer cancels, '
               'the activity ends with no change. On Confirm, the system checks the password against the stored hash.',
               'A wrong password shows “Password is wrong. Account not deactivated.” and the customer may try again. A correct password sets User.Deleted_at '
               'to the current time (a soft delete that keeps order history), signs the customer out and returns to the home page. The account can no '
               'longer sign in until support restores it.'],
         tests=[
             T('Invalid', 'Wrong password', 'Password: WrongPass1',
               'Account stays active. Toast “Password is wrong. Account not deactivated.”',
               [S('M1_4_Deactivate_invalid_input', 'Wrong password typed', 'The confirmation dialog asks for the password; a wrong password is typed.'),
                S('M1_4_Deactivate_invalid_after', 'Deactivation refused', 'The error toast appears and the switch returns to off.')]),
             T('Valid', 'Correct password', 'Password: Report1234',
               'Account deactivated; toast “Account deactivated. Goodbye for now.”; signed out; later sign-in shows “This account was deactivated …”.',
               [S('M1_4_Deactivate_valid_input', 'Correct password typed', 'The customer confirms with the correct password.'),
                S('M1_4_Deactivate_valid_after', 'Account deactivated', 'The success toast is shown just before the customer is signed out.'),
                S('M1_4_Deactivate_redirect', 'Returned to the home page', 'The customer is signed out and returned to the home page.'),
                S('M1_4_Login_deactivated', 'Deactivated account cannot sign in', 'Signing in again shows “This account was deactivated. Contact us to restore it.”')]),
         ]),
    dict(id='1.5', name='Redeem Points for Reward Voucher (Unique Feature)', crud='Unique', ad='AD_M1_5_Unique_Redeem_Points_for_Voucher',
         fr='The system shall let a customer exchange loyalty points for a reward voucher that can be used at checkout.',
         desc=['This is Chong Meng Wei’s unique feature. The Rewards tab shows the points balance and the reward catalogue (promotions with a points cost). '
               'When the customer picks a reward and confirms Redeem, the system starts a database transaction and locks the reward row so two customers '
               'cannot take the last voucher at the same time.',
               'Four checks follow: the account is active and the reward exists and is not paused; the reward is released, not expired and still has stock; '
               'the customer is under the per-member limit; and the customer has enough points. If any check fails the transaction is rolled back and the '
               'reason is shown, for example “You need 120 more points for this reward.” If all pass, a User_Voucher row with the points spent is inserted and '
               'committed, the new voucher and lower balance are shown, and the customer can use the voucher at checkout later.'],
         tests=[
             T('Invalid', 'Not enough points', 'Balance 0 points; reward “Report test reward” costs 50 points',
               'Redeem button not offered; card shows “Need 50 more pts” with a progress bar.',
               [S('M1_5_Redeem_invalid_locked', 'Rewards locked for lack of points', 'With 0 points every reward card is locked and shows how many more points are needed.')]),
             T('Valid', 'Enough points after completing an order', 'Balance 53 points (order #41 completed); redeem “Report test reward” (50 points)',
               'Voucher added to My vouchers; balance falls to 3 points; toast “Report test reward is yours …”.',
               [S('M1_5_Redeem_before', 'Reward available to redeem', 'After the completed order the balance is 53 points and the reward shows a Redeem button.'),
                S('M1_5_Redeem_confirm', 'Redeem confirmation', 'The dialog explains that 50 points will be spent, the balance left and the expiry date.'),
                S('M1_5_Redeem_valid_after', 'Reward redeemed', 'The success toast is shown and the balance drops to 3 points.'),
                S('M1_5_My_vouchers', 'Voucher in My vouchers', 'The redeemed voucher is listed under My vouchers, ready to use at checkout.')]),
         ]),
]

P2 = [
    dict(id='2.1', name='Create Promotion', crud='Create', ad='AD_M2_1_Create_Promotion',
         fr='The system shall let a manager create a promotion with a unique code, discount, limits, minimum spend, points cost and release / expiry dates.',
         desc=['The manager opens Promotions, clicks New promotion and fills in code, title, discount percentage, total limit, minimum spend, points cost, '
               'per-member limit, release and expiry. On Save the system validates each field: the code must be 4–20 characters of A–Z, 0–9 or dash, the '
               'discount 1–100, the per-member limit 1–100, the points cost 0–1,000,000 and the expiry must be after the release.',
               'If the fields are valid the system checks that the code is unique. Any problem is highlighted on the form (for example “This code already exists.”) '
               'and the manager corrects it. Otherwise the Promotion row is inserted, the new card is added to the promotion board and a success toast is shown.'],
         tests=[
             T('Invalid', 'Several invalid fields', 'Code: a!\nTitle: (empty)\nDiscount: 0\nPer-member limit: 0\nRelease 10 Jan 2027, Expiry 1 Jan 2027',
               'Not created. “4–20 characters: A–Z, 0–9 or dash.”, “Give the campaign a short title.”, “Between 1 and 100.” (twice), “Must be after the release.”',
               [S('M2_1_Create_before', 'New promotion form', 'The empty New promotion form.'),
                S('M2_1_Create_invalid_input', 'Invalid promotion data', 'A bad code, no title, 0% discount, a per-member limit of 0 and an expiry before the release.'),
                S('M2_1_Create_invalid_after', 'Promotion errors shown', 'The form shows a message under each invalid field and nothing is saved.')]),
             T('Invalid', 'Duplicate code', 'Code: WELCOME15 (already exists), other fields valid', 'Not created. “This code already exists.”',
               [S('M2_1_Create_duplicate_after', 'Duplicate code rejected', 'WELCOME15 is already used, so the code field shows “This code already exists.”')]),
             T('Valid', 'New 10% promotion', 'Code: RPTTEST10; Title: Report test 10% off; Discount 10; Limit 50; Min spend 5; Points 0; Per member 1; Release now; Expiry 31 Jan 2027',
               'Created; toast “RPTTEST10 created — active”; new card on the board.',
               [S('M2_1_Create_valid_input', 'Valid promotion data', 'All fields contain valid values.'),
                S('M2_1_Create_valid_after', 'Promotion created', 'The promotion is saved and appears on the board as Live.')]),
         ]),
    dict(id='2.2', name='View Promotion Board', crud='Retrieve', ad='AD_M2_2_View_Promotion_Board',
         fr='The system shall show managers all promotions with their status, usage and statistics, with search and status filters.',
         desc=['When the manager opens Promotions, the system reads every promotion with its redemption count and labels each one Scheduled, Live, Paused, '
               'Sold out or Expired by comparing the dates, the active flag and the usage limit. Summary statistics and the promotion cards are displayed.',
               'The manager may filter by a status tab or type a code or title. The system shows only matching promotions; if nothing matches it shows '
               '“No promotions match” and the manager can change the search. The activity ends when the manager has reviewed the promotions.'],
         tests=[
             T('Valid', 'Open the board', 'Signed in as manager; open Promotions', 'Board shows statistics and the Live, Scheduled and Expired promotion cards.',
               [S('M2_2_Board_valid', 'Promotion board', 'The full promotion board with the summary statistics and every promotion card.')]),
             T('Invalid', 'Search with no match', 'Search: zzzz', 'Empty state “No promotions match”.',
               [S('M2_2_Board_no_match', 'No promotion matches the search', 'No promotion code or title contains “zzzz”, so the empty-state message is shown.')]),
         ]),
    dict(id='2.3', name='Update / Pause Promotion', crud='Update', ad='AD_M2_3_Update_or_Pause_Promotion',
         fr='The system shall let a manager edit a promotion or pause / resume it without deleting it.',
         desc=['The manager opens the menu on a promotion card and chooses an action. Pause / Resume simply flips Is_active and refreshes the card. '
               'Edit opens the form; after Save the fields are validated again.',
               'Two extra business rules protect promotions already in use: the new total limit cannot be below the number of redemptions so far, and the '
               'points cost cannot be removed once members have bought the reward with points. Problems are highlighted (for example “Limit is below current '
               'redemptions.”); otherwise the Promotion row is updated and “Promotion updated” is shown.'],
         tests=[
             T('Invalid', 'Discount out of range', 'Promotion RPTTEST10\nDiscount: 150\nLimit: abc', 'Not saved. “Between 1 and 100.” and the limit error.',
               [S('M2_3_Update_invalid_input', 'Invalid update', 'A 150% discount and a non-numeric limit are typed into the edit form.'),
                S('M2_3_Update_invalid_after', 'Update errors shown', 'The fields are highlighted and the promotion is unchanged.')]),
             T('Valid', 'Change title and discount', 'Title: Report test 12% off; Discount: 12', 'Saved; toast “RPTTEST10 updated”; card shows 12%.',
               [S('M2_3_Update_valid_input', 'Valid update', 'A new title and a 12% discount are entered.'),
                S('M2_3_Update_valid_after', 'Promotion updated', 'The card now shows the new title and 12% discount.')]),
             T('Valid', 'Pause the promotion', 'Click Pause on RPTTEST10', 'Promotion paused; card moves to Paused.',
               [S('M2_3_Pause_valid_after', 'Promotion paused', 'The promotion is paused and can no longer be used at checkout until resumed.')]),
         ]),
    dict(id='2.4', name='Delete Promotion', crud='Delete', ad='AD_M2_4_Delete_Promotion',
         fr='The system shall let a manager delete a promotion that has not been redeemed with points.',
         desc=['The manager chooses Delete on a card and confirms. If cancelled, nothing changes. On confirm, the system counts the member vouchers that were '
               'bought with points for this promotion.',
               'If any exist the delete is refused with “Members have redeemed this … with points, so it can’t be deleted. Deactivate it instead.” because '
               'deleting it would take away vouchers customers paid for. Otherwise the Promotion row is deleted, the card is removed and a success message is shown.'],
         tests=[
             T('Invalid', 'Reward already redeemed with points', 'Delete RPTREWARD (redeemed once with 50 points)',
               'Not deleted. “Members have redeemed this 1 time with points, so it can’t be deleted. Deactivate it instead.”',
               [S('M2_4_Delete_blocked_confirm', 'Delete confirmation for a redeemed reward', 'The manager is asked to confirm deleting RPTREWARD.'),
                S('M2_4_Delete_invalid_after', 'Delete refused', 'Because a member bought this reward with points, the delete is refused with an explanation.')]),
             T('Valid', 'Unused promotion', 'Delete RPTTEST10 (never redeemed)', 'Deleted; toast “RPTTEST10 deleted”; card removed.',
               [S('M2_4_Delete_valid_confirm', 'Delete confirmation', 'The confirmation dialog warns that the delete is permanent.'),
                S('M2_4_Delete_valid_after', 'Promotion deleted', 'The promotion card is removed and the toast confirms the delete.')]),
         ]),
]

P3 = [
    dict(id='3.1', name='Create Staff Account', crud='Create', ad='AD_M3_1_Create_Staff_Account',
         fr='The system shall let a Super Admin create staff accounts (Manager, Kitchen Staff or Courier) with a unique work e-mail.',
         desc=['The Super Admin opens Staff & roles, clicks Add staff and enters name, work e-mail, phone, role, the café (for kitchen staff), the plate '
               'number (for couriers) and an optional password. The system validates the fields, the role and the café and checks that the e-mail is not used '
               'by another staff member; errors such as “Another staff member uses this email.” are highlighted.',
               'If a password was typed it must have at least 8 characters with a letter and a number; if not, the system generates a random temporary password. '
               'The password is hashed, the Staff row is inserted, and the new row is shown together with the temporary password (displayed once only) so the '
               'Super Admin can pass the login details to the new staff member.'],
         tests=[
             T('Invalid', 'Invalid staff details', 'Name: (empty)\nEmail: not-email\nPhone: abc\nRole: Courier\nPassword: abc',
               'Not created. “Enter a name.”, “Enter a valid work email.”, “Enter a valid phone number.”, password rule message.',
               [S('M3_1_Create_before', 'Add staff form', 'The empty Add staff dialog.'),
                S('M3_1_Create_invalid_input', 'Invalid staff data', 'No name, an invalid e-mail and phone and a 3-character password.'),
                S('M3_1_Create_invalid_after', 'Staff errors shown', 'Every invalid field shows its message and no account is created.')]),
             T('Invalid', 'E-mail already used', 'Email: aina.manager@cafedash.com (existing manager)', 'Not created. “Another staff member uses this email.”',
               [S('M3_1_Create_duplicate_after', 'Duplicate staff e-mail', 'The e-mail belongs to an existing manager, so the account is refused.')]),
             T('Valid', 'New courier', 'Name: Report Courier; Email: report.courier@cafedash.test; Phone: 012-1112222; Role: Courier; Plate: RPT 1234; Password: (blank)',
               'Created; toast “Report Courier added as Courier”; temporary password shown once.',
               [S('M3_1_Create_valid_input', 'Valid staff data', 'All details are valid; the password is left blank so one is generated.'),
                S('M3_1_Create_valid_after', 'Staff account created', 'The new courier is listed and the generated temporary password is displayed once.')]),
         ]),
    dict(id='3.2', name='Search & View Users', crud='Retrieve', ad='AD_M3_2_Search_and_View_Users',
         fr='The system shall let Super Admins list and search staff, and managers list and search members, by name, e-mail, role / tier and status.',
         desc=['The user opens Staff & roles or Members. The system first checks that the signed-in role may open the page – Staff & roles is for Super Admin '
               'only – and shows an access-denied page otherwise.',
               'Allowed users see the account list with role or tier and status. Typing a name or e-mail or picking a filter returns the matching accounts with '
               'page numbers; when nothing matches, “No accounts match your search” is shown and the user can search again.'],
         tests=[
             T('Valid', 'List and search staff', 'Super Admin; open Staff & roles; search “Kitchen”', 'Staff list shown; search returns kitchen staff only.',
               [S('M3_2_Staff_list_valid', 'Staff & roles list', 'All staff with their role, café / plate, status and last sign-in.'),
                S('M3_2_Staff_search_valid', 'Staff search result', 'Only staff matching “Kitchen” are listed.')]),
             T('Valid', 'List and search members', 'Open Members; search “report_tester”', 'Member list shown; search returns the one member.',
               [S('M3_2_Members_valid', 'Members list', 'All customer accounts with tier, points and status.'),
                S('M3_2_Members_search_valid', 'Member search result', 'The search finds the test member.')]),
             T('Invalid', 'Search with no match', 'Search: zzzzqq', '“No accounts match your search.”',
               [S('M3_2_Staff_search_no_match', 'No staff match', 'No staff name or e-mail contains the search text, so the empty state is shown.')]),
             T('Invalid', 'Manager opens Staff & roles', 'Signed in as Manager (aina.manager)', 'Access denied: “Forbidden: your role (Manager) cannot open this page.”',
               [S('M3_2_Staff_access_denied', 'Manager denied access', 'Only Super Admins may manage staff, so the manager receives an access-denied response.')]),
         ]),
    dict(id='3.3', name='Update Staff Role & Details', crud='Update', ad='AD_M3_3_Update_Staff_Role_and_Details',
         fr='The system shall let a Super Admin edit staff details, change their role and reset their password, but never change their own or another Super Admin’s account.',
         desc=['From the row menu the Super Admin chooses Edit details, a new role or Reset password. The system first refuses any change to the signed-in '
               'account or another Super Admin with “Super Admin accounts are protected.” – those rows have no menu.',
               'Edit details validates the fields and e-mail and highlights errors. A role change updates the Staff row and clears the café or plate that no longer '
               'applies to the new role. Reset password generates a temporary password and stores its hash. Each successful action refreshes the row and shows a message.'],
         tests=[
             T('Valid', 'Protected rows', 'Search “Report”', 'The Super Admin’s own row is protected and has no actions.',
               [S('M3_3_Protected_rows', 'Protected Super Admin rows', 'The signed-in Super Admin row cannot be changed; the courier row has an actions menu.'),
                S('M3_3_Row_menu', 'Row actions menu', 'The menu offers Edit details, Make Manager / Kitchen Staff, Reset password, Suspend and Deactivate.')]),
             T('Invalid', 'Invalid e-mail and phone', 'Email: bad\nPhone: 1', 'Not saved. “Enter a valid work email.”, “Enter a valid phone number.”',
               [S('M3_3_Edit_invalid_after', 'Edit errors shown', 'The edit dialog shows the two errors and nothing is changed.')]),
             T('Valid', 'Change phone, role and password', 'Phone: 012-9998888; Make Kitchen Staff; Reset password',
               'Each change saved with its own success toast; a new temporary password is shown.',
               [S('M3_3_Edit_valid_after', 'Details updated', 'The new phone number is saved.'),
                S('M3_3_Role_valid_after', 'Role changed', 'The courier becomes Kitchen Staff; the plate number no longer applies.'),
                S('M3_3_Reset_confirm', 'Reset password confirmation', 'The Super Admin confirms resetting the password.'),
                S('M3_3_Reset_valid_after', 'Password reset', 'A new temporary password is generated and shown once.')]),
         ]),
    dict(id='3.4', name='Suspend / Deactivate Account', crud='Delete', ad='AD_M3_4_Suspend_or_Deactivate_Account',
         fr='The system shall let Super Admins suspend, reactivate or deactivate staff, and managers suspend, reactivate or deactivate members.',
         desc=['The user picks Suspend, Deactivate or Reactivate on a staff or member row and confirms. Protected targets (own account or a Super Admin) are refused. '
               'An unknown status is rejected with “Invalid status.”',
               'Otherwise the system updates Staff.Status, or User.Suspend / Deleted_at for members, refreshes the status badge, and the account can no longer sign in '
               '(or can sign in again after reactivation). Accounts are never physically deleted, so their order history stays complete.'],
         tests=[
             T('Valid', 'Suspend a staff member', 'Suspend access for Report Courier', 'Status becomes Suspended; staff cannot sign in.',
               [S('M3_4_Suspend_confirm', 'Suspend staff confirmation', 'The Super Admin is asked to confirm suspending the account.'),
                S('M3_4_Suspend_valid_after', 'Staff suspended', 'The status badge changes to Suspended.')]),
             T('Valid', 'Suspend and lift suspension of a member', 'Suspend report_tester, then Lift suspension',
               'Member suspended, then active again; toast “report_tester is now active”.',
               [S('M3_4_Member_suspend_confirm', 'Suspend member confirmation', 'The manager confirms suspending the member.'),
                S('M3_4_Member_suspend_after', 'Member suspended', 'The member’s status is Suspended.'),
                S('M3_4_Member_reactivate_after', 'Suspension lifted', 'Lift suspension restores the member to Active.')]),
             T('Invalid', 'Change a protected account', 'Try to act on the signed-in Super Admin row', 'No action available – “Super Admin accounts are protected.”',
               [S('M3_3_Protected_rows', 'Protected account has no actions', 'The protected row has no menu, so it cannot be suspended or deactivated.')]),
         ]),
]
