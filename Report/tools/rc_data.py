# -*- coding: utf-8 -*-
"""Mockup explanations, Chapter 3 module write-ups, user manual steps and data-dictionary descriptions."""

# ------------------------------------------------------------------ Mockups (Report/Mockups/<file>.png)
MOCKUPS = {
    'M1': [
        ('M1_Sign_Up', 'Sign Up', 'A centred card with username, e-mail, phone, password and confirm password fields and a Create account button. Each field has a '
         'hint and space for an error message under it. A link at the bottom takes existing customers to Sign in.'),
        ('M1_Login', 'Sign in', 'The customer signs in with a username or e-mail and a password. The card also links to Forgot password and Sign Up, and shows '
         'messages such as a deactivated account.'),
        ('M1_My_Profile', 'My Profile dashboard', 'The customer dashboard: a points card with the tier and the progress bar to the next tier, the contact '
         'information card with an Edit button, the recent orders and the Deactivate account switch.'),
        ('M1_Addresses', 'Delivery addresses', 'Saved addresses are shown as cards with label, recipient, phone and address and a Default badge. The Add '
         'address dialog has label, recipient, phone, street lines, city, postcode, state and a Set as default tick box.'),
        ('M1_Deactivate_Confirm', 'Deactivate account confirmation', 'A warning dialog explains what deactivation means and asks for the current password '
         'before the Deactivate button can be used.'),
        ('M1_Rewards', 'Rewards (unique feature)', 'The rewards catalogue shows each reward with its points cost. Rewards the customer can afford have a '
         'Redeem button; the others show how many more points are needed. My vouchers lists the vouchers already redeemed.'),
    ],
    'M2': [
        ('M2_Promotion_Board', 'Promotion board', 'Summary statistics at the top, status tabs (All, Live, Scheduled, Paused, Expired) and a search box, then '
         'one card per promotion showing code, title, discount, usage bar, dates and a menu for Edit, Pause and Delete.'),
        ('M2_Promotion_Form', 'New / Edit promotion form', 'A dialog with code, title, description, discount %, total limit, minimum spend, points cost, '
         'per-member limit, release and expiry date-time fields, with an error area under each field.'),
        ('M2_Delete_Promotion', 'Delete promotion confirmation', 'A red warning dialog naming the promotion, with Cancel and Delete permanently buttons.'),
    ],
    'M3': [
        ('M3_Staff_and_Roles', 'Staff & roles', 'A searchable, filterable table of staff with name, e-mail, role, café or plate, status and last sign-in. '
         'Each row (except protected Super Admins) has an actions menu.'),
        ('M3_Add_Staff', 'Add staff', 'A dialog with name, work e-mail, phone, role, café (for kitchen staff), plate number (for couriers) and an optional '
         'password.'),
        ('M3_Temporary_Password', 'Temporary password', 'After creating a staff account or resetting a password the generated password is shown once with a '
         'Copy button and a reminder that it will not be shown again.'),
        ('M3_Members', 'Members', 'A searchable table of customer accounts with tier, points, orders, status and actions to suspend, lift a suspension or '
         'deactivate.'),
    ],
    'M4': [
        ('M4_Cafe_Menu', 'Café menu', 'The café header with rating and address, category tabs and the dish cards with photo, price and an Add button. '
         'Sold-out dishes are greyed out.'),
        ('M4_Dish_Options', 'Dish options', 'The dish dialog: photo, description, quantity stepper, sugar and ice levels for drinks, a remark box and the '
         'Add to cart button showing the line price.'),
        ('M4_Cart', 'Cart drawer', 'A side drawer listing the cart lines with options, quantity steppers and Remove, the subtotal, a Clear cart link and the '
         'Checkout button.'),
        ('M4_Checkout', 'Checkout', 'Delivery / pickup choice, saved address cards, voucher cards and a code box on the left; the order summary with subtotal, '
         'discount, SST and total and the Pay button on the right.'),
    ],
    'M5': [
        ('M5_Manager_Deliveries', 'Live Orders (manager)', 'Two tabs, Ready for Pickup and Active Deliveries. Each order card shows café, total, address and '
         'customer, with Assign, Reassign or Remove Courier buttons.'),
        ('M5_Assign_Courier', 'Assign courier', 'A dialog listing available couriers with name, phone and plate number; clicking one assigns it.'),
        ('M5_Remove_Courier', 'Remove / reassign courier', 'A dialog asking for the reason, with Keep courier and Remove courier buttons.'),
        ('M5_Courier_Deliveries', 'My Deliveries (courier)', 'The courier sees assigned orders with customer, phone, address and items, the Start GPS switch '
         'and the next status button (Out for Delivery or Delivered).'),
        ('M5_Live_Tracking', 'Live tracking (unique feature)', 'The customer’s tracking page: a map with café, courier and home markers, the ETA in minutes, '
         'the status timeline and the ordered items.'),
    ],
    'M6': [
        ('M6_Kitchen_Queue', 'Kitchen queue', 'Counters for Pending, Accepted, Preparing and Ready, then one ticket card per order with items, options, '
         'remarks, address, the next status button and Cancel ticket.'),
        ('M6_Cancel_Ticket', 'Cancel ticket', 'A dialog warning that the customer will be refunded, with a reason box and Keep ticket / Cancel ticket buttons.'),
    ],
    'M7': [
        ('M7_Home_and_Search', 'Home and search', 'The customer home page with a search box, category chips and café cards with photo, rating and type.'),
        ('M7_Admin_Menu', 'Cafés & menu (manager)', 'The café list and, for the chosen café, a menu table with photo, name, category, price, availability '
         'pill and Edit / Delete buttons, plus a filter box and Add dish.'),
        ('M7_Dish_Form', 'Add / Edit dish', 'A dialog with name, category, price, description, availability (In stock / Sold out) and photo upload with preview.'),
        ('M7_Delete_Dish', 'Delete dish confirmation', 'A dialog explaining that past receipts keep the dish name and price, with Cancel and Delete dish.'),
    ],
    'M8': [
        ('M8_Rate_Order', 'Rate this order', 'Five selectable stars and a comment box with a character counter, and the Submit button.'),
        ('M8_My_Reviews', 'My reviews', 'Tabs for To review and My reviews; each review card shows the stars, comment, date, café reply and an Edit button '
         'while the 24-hour window is open.'),
        ('M8_Admin_Reviews', 'Reviews & ratings (manager)', 'Statistics (average rating, open issues, hidden), filters and a table of reviews with an actions '
         'menu for Reply, Hide and Restore.'),
        ('M8_Reply_Review', 'Reply to review', 'The original review, a reply box and an issue status selector (Pending, Investigating, Resolved).'),
    ],
    'M9': [
        ('M9_Order_Success_Receipt', 'Order success and receipt', 'A thank-you header, the order number and PIN, then the receipt with items, options, '
         'subtotal, discount, SST, total and payment reference, with Print and Track order buttons.'),
        ('M9_My_Orders', 'My orders', 'The customer’s order history with a search box, status filter and date range, and one row per order with status and total.'),
        ('M9_Admin_Bills', 'Bills & receipts (manager)', 'Statistics, search, status and date filters, the Archived filter and the bill table with an '
         'actions menu.'),
        ('M9_Bill_Receipt', 'Bill receipt (manager)', 'The receipt snapshot of a bill as stored at payment time, including billing note and re-issue time.'),
        ('M9_Bill_Note', 'Billing note / re-issue', 'A dialog with the billing note box and a Re-issue receipt tick box.'),
        ('M9_Archive_Bill', 'Archive bill confirmation', 'A dialog explaining the archive rule, with Cancel and Archive buttons.'),
    ],
}

# ------------------------------------------------------------------ Chapter 3 per-module write-up
MOD_INFO = {
    'M1': dict(
        desc='Module 1 manages the customer’s own account. Visitors register; customers sign in, view and update their profile and delivery '
             'addresses, see their loyalty points and tier, deactivate their account, and redeem points for reward vouchers.',
        features=['Registration with automatic sign-in and hashed passwords', 'Profile dashboard with points balance, loyalty tier and progress bar',
                  'Up to 10 delivery addresses with a default address', 'Soft-delete account deactivation confirmed by password',
                  'Unique feature: redeem points for reward vouchers inside a locked database transaction'],
        val=[('Username', '3–30 letters, numbers, dots or underscores; unique', '3–30 letters, numbers, dots or underscores. / That username is taken.'),
             ('E-mail', 'Valid e-mail format; unique', 'Enter a valid email address. / That email already has an account.'),
             ('Phone', 'Optional, 9–20 digits', 'Enter a valid phone number.'),
             ('Password', 'At least 8 characters with a letter and a number', 'Password must be at least 8 characters. / … needs a letter and a number.'),
             ('Confirm password', 'Same as password', 'Passwords do not match.'),
             ('Address fields', 'Label, recipient, street, city and state required; 5-digit postcode', 'Who is receiving the order? / Malaysian postcodes have 5 digits.'),
             ('Address count', 'Maximum 10 addresses', 'You can save up to 10 addresses.'),
             ('Deactivate password', 'Must match the stored hash', 'Password is wrong. Account not deactivated.'),
             ('Redeem reward', 'Enough points, reward live and in stock, under limit', 'You need N more points for this reward.')]),
    'M2': dict(
        desc='Module 2 lets managers run promotions. A promotion can be a normal discount code, or a reward that members buy with points. Managers create, '
             'view, edit, pause, resume and delete promotions; customers use them at checkout.',
        features=['Promotion board with live status (Scheduled, Live, Paused, Sold out, Expired) and statistics',
                  'Limits: total redemptions, per-member limit, minimum spend, release and expiry date',
                  'Points cost turns a promotion into a loyalty reward', 'Pause / resume without deleting',
                  'Delete is blocked when members have bought the reward with points'],
        val=[('Code', '4–20 characters A–Z, 0–9 or dash; unique', '4–20 characters: A–Z, 0–9 or dash. / This code already exists.'),
             ('Title', 'Required', 'Give the campaign a short title.'),
             ('Discount %', '1–100', 'Between 1 and 100.'),
             ('Total limit', 'Whole number or empty; not below current redemptions', 'Whole number, or leave empty for unlimited.'),
             ('Minimum spend / points cost', 'Zero or more', 'Zero or more.'),
             ('Per-member limit', '1–100', 'Between 1 and 100.'),
             ('Expiry', 'After the release date', 'Must be after the release.')]),
    'M3': dict(
        desc='Module 3 is user administration. The Super Admin creates and manages staff accounts and their roles; managers manage customer (member) '
             'accounts. Accounts are suspended or deactivated rather than deleted so history is kept.',
        features=['Create Manager, Kitchen Staff and Courier accounts with generated temporary passwords',
                  'Search and filter staff and members with pagination', 'Change role, edit details and reset password',
                  'Suspend, reactivate and deactivate accounts', 'Super Admin accounts are protected from changes'],
        val=[('Name', 'Required', 'Enter a name.'), ('Work e-mail', 'Valid format; unique among staff', 'Enter a valid work email. / Another staff member uses this email.'),
             ('Phone', 'Optional, 9–20 digits', 'Enter a valid phone number.'), ('Role', 'Manager, Kitchen Staff or Courier', 'Pick Manager, Kitchen Staff or Courier.'),
             ('Café', 'Required for kitchen staff', 'Pick a café from the list.'),
             ('Password', 'Empty (generated) or ≥ 8 characters with a letter and a number', 'Password must be at least 8 characters.'),
             ('Target account', 'Not the signed-in account or another Super Admin', 'Super Admin accounts are protected.')]),
    'M4': dict(
        desc='Module 4 covers ordering: adding dishes to the cart with options, viewing and changing the cart, applying vouchers and paying through Stripe '
             'Checkout to place the order.',
        features=['Dish options: quantity, sugar and ice level, remark', 'Cart re-priced from the database every time it is shown',
                  'Voucher codes and member reward vouchers with full rule checks', 'Delivery or pickup with saved addresses',
                  'Stripe Checkout card payment (test mode) with 6% SST'],
        val=[('Dish', 'Must still be on the menu and in stock', 'That item is no longer on the menu. / Sorry, X is sold out right now.'),
             ('Quantity', '1–20 per line', 'No message – the quantity is capped at 20.'),
             ('Voucher', 'Exists, active, within dates, minimum spend met, stock and per-member limit', 'Spend at least RMx to use this voucher.'),
             ('Checkout', 'Signed in, cart not empty, address chosen for delivery', 'Redirect to Sign in. / Add a delivery address before paying.'),
             ('Payment', 'Confirmed by Stripe', 'Payment cancelled — nothing was charged. Your cart is still here.')]),
    'M5': dict(
        desc='Module 5 handles delivery. Managers assign, remove and reassign couriers; couriers update the delivery progress and share GPS; customers follow '
             'the courier on a live map.',
        features=['Ready for Pickup and Active Deliveries boards that refresh automatically', 'Courier availability check when assigning',
                  'Remove / reassign courier with a logged reason', 'Courier GPS sharing through the browser Geolocation API',
                  'Unique feature: live tracking map with courier position and ETA'],
        val=[('Courier', 'Selected, active and not on another delivery', 'Selected courier is not available.'),
             ('Order', 'All cafés Ready before assignment', 'Cannot assign courier until all cafés have marked their orders as Ready for Pickup.'),
             ('Reason', '5–200 characters', 'Give a reason of at least 5 characters.'),
             ('Status change', 'Assigned courier only; allowed next status only', 'You are not assigned to this delivery. / Cannot change from X to Y.')]),
    'M6': dict(
        desc='Module 6 is the kitchen side. Every paid order creates one ticket per café; kitchen staff see only their café’s queue, move tickets through the '
             'preparation steps and can cancel a ticket with a reason, which refunds the customer.',
        features=['Automatic ticket per café on payment', 'Live queue with status counters', 'Accept → Preparing → Ready steps in order',
                  'Cancel with reason and automatic Stripe refund', 'Customer is messaged when a ticket is cancelled'],
        val=[('Café', 'Ticket must belong to the staff member’s café', 'This order does not belong to your assigned café.'),
             ('Status', 'Only the next allowed step', 'Cannot change from X to Y for your café.'),
             ('Reason', '5–200 characters', 'Give a reason of at least 5 characters.'),
             ('Cancel', 'Ticket Pending, Accepted or Preparing', 'Only tickets that are Pending, Accepted or Preparing can be cancelled by the kitchen.')]),
    'M7': dict(
        desc='Module 7 manages café menus. Managers add, edit, mark sold out and delete dishes; customers browse cafés and dishes and search the menu.',
        features=['Dish photo upload stored per café', 'Categories (Main, Beverage, Dessert, Snack …)', 'In stock / Sold out availability',
                  'Customer search and category browsing', 'Receipts keep dish names after a dish is deleted'],
        val=[('Name', 'Required; unique within the café', 'Enter the dish name. / This café already has a dish with this name.'),
             ('Category', 'One of the list', 'Pick a category.'), ('Price', 'RM0.10 – RM9999', 'Price between RM0.10 and RM9999.'),
             ('Photo', 'Required for a new dish; JPG / PNG / WEBP', 'Add a photo of the dish.'),
             ('Availability', 'In stock or Sold out', 'Pick In stock or Sold out.')]),
    'M8': dict(
        desc='Module 8 collects feedback. Customers rate delivered orders and may edit within 24 hours; managers read, reply, set an issue status and hide or '
             'restore reviews; café ratings are recalculated automatically.',
        features=['One review per delivered order', '24-hour customer edit window', 'Manager reply with issue status',
                  'Hide / restore inappropriate reviews', 'Unique feature: automatic café rating recalculation'],
        val=[('Rating', '1–5 stars', 'Choose 1 to 5 stars.'), ('Comment', '10–1000 characters', 'Please write at least 10 characters.'),
             ('Order', 'Own delivered order not yet reviewed', 'You have already reviewed this order.'),
             ('Edit time', 'Within 24 hours and not hidden', 'The 24-hour edit window has passed.'),
             ('Reply', '1–1000 characters', 'Write a reply for the customer.'),
             ('Issue status', 'Pending, Investigating or Resolved', 'Pick a status.')]),
    'M9': dict(
        desc='Module 9 keeps the bills. A receipt snapshot is saved at payment; customers search their order history; managers search all bills, add notes, '
             're-issue receipts and archive or restore bills.',
        features=['Receipt snapshot with names, prices and options', 'Search by ID / name, status and date range',
                  'Billing note and receipt re-issue', 'Archive / restore with a one-year retention rule', 'Printable receipts'],
        val=[('Date range', 'End date not before start date', 'The end date is before the start date.'),
             ('Billing note', 'Empty or 3–255 characters', 'Write at least 3 characters, or leave it empty.'),
             ('Re-issue', 'Paid bills only', 'Only paid bills can have their receipt re-issued.'),
             ('Archive', 'Refunded / failed, or older than 1 year', 'Only refunded or failed bills, or bills older than 1 year, can be archived.')]),
}

# ------------------------------------------------------------------ User manual: module -> [(task, [(step text, screenshot or None)])]
MANUAL = {
    'M1': [
        ('Create an account', [('Click Sign Up on the top bar to open the registration form.', 'M1_1_Register_before'),
                               ('Fill in username, e-mail, phone and password twice, then click Create account.', 'M1_1_Register_valid_input'),
                               ('You are signed in and taken to your dashboard.', 'M1_1_Register_valid_after')]),
        ('Update contact details and addresses', [('Open My Profile from the top bar.', 'M1_2_Profile_valid'),
                                                  ('Click Edit on Contact information, change the details and click Save.', 'M1_3_Contact_valid_input'),
                                                  ('Click Add address, fill in the address and click Save address.', 'M1_3_Address_valid_input'),
                                                  ('The address appears in the Delivery addresses list.', 'M1_3_Address_valid_after')]),
        ('Redeem points for a reward', [('Open the Rewards tab. Rewards you can afford show a Redeem button.', 'M1_5_Redeem_before'),
                                        ('Click Redeem and confirm by clicking Spend … pts.', 'M1_5_Redeem_confirm'),
                                        ('The voucher appears in My vouchers and can be chosen at checkout.', 'M1_5_My_vouchers')]),
        ('Deactivate your account', [('Switch on Deactivate account, type your password and click Deactivate.', 'M1_4_Deactivate_valid_input'),
                                     ('You are signed out and returned to the home page.', 'M1_4_Deactivate_redirect')]),
    ],
    'M2': [
        ('Create a promotion', [('Open Promotions in the side bar and click New promotion.', 'M2_1_Create_before'),
                                ('Fill in the code, title, discount, limits and dates and click Save.', 'M2_1_Create_valid_input'),
                                ('The new promotion appears on the board.', 'M2_1_Create_valid_after')]),
        ('Edit or pause a promotion', [('Open the menu on a promotion card and choose Edit; change the fields and click Save.', 'M2_3_Update_valid_input'),
                                       ('Choose Pause on the menu to stop the promotion temporarily.', 'M2_3_Pause_valid_after')]),
        ('Delete a promotion', [('Choose Delete on the menu and click Delete permanently.', 'M2_4_Delete_valid_confirm'),
                                ('The card is removed from the board.', 'M2_4_Delete_valid_after')]),
    ],
    'M3': [
        ('Add a staff member (Super Admin)', [('Open Staff & roles and click Add staff.', 'M3_1_Create_before'),
                                              ('Fill in the details, choose the role and click Create account.', 'M3_1_Create_valid_input'),
                                              ('Copy the temporary password shown and give it to the staff member.', 'M3_1_Create_valid_after')]),
        ('Change a role or reset a password', [('Open the row menu of the staff member.', 'M3_3_Row_menu'),
                                               ('Choose the new role or Reset password and confirm.', 'M3_3_Reset_confirm')]),
        ('Suspend an account', [('Choose Suspend access on the row menu and confirm.', 'M3_4_Suspend_confirm'),
                                ('For customers, open Members and use Suspend / Lift suspension in the same way.', 'M3_4_Member_suspend_confirm')]),
    ],
    'M4': [
        ('Add dishes to the cart', [('Open a café and click a dish; choose the quantity and options and click Add to cart.', 'M4_1_Add_valid_input'),
                                    ('Click the cart icon to open the cart; use + and − to change quantities.', 'M4_2_Cart_view_valid')]),
        ('Check out and pay', [('Click Checkout, choose Delivery or Pickup and an address, and pick a voucher if you have one.', 'M4_5_Checkout_valid_input'),
                               ('Click Pay; on the Stripe page enter the card details and click Pay.', 'M4_5_Pay_valid_input'),
                               ('The order success page shows your order number and receipt.', 'M4_5_Pay_valid_after')]),
    ],
    'M5': [
        ('Assign a courier (manager)', [('Open Live Orders; ready orders are in the Ready for Pickup tab.', 'M5_2_Ready_list_valid'),
                                        ('Click Assign Courier and click the courier to assign.', 'M5_1_Assign_modal'),
                                        ('To change the courier, click Reassign Courier, type a reason and pick a new courier.', 'M5_4_Reassign_input')]),
        ('Deliver an order (courier)', [('Sign in on the Courier tab and open My Deliveries.', 'M5_3_Courier_list_valid'),
                                        ('Click Start GPS, then Out for Delivery when you leave the café.', 'M5_3_GPS_on_valid'),
                                        ('Click Delivered when the customer receives the order.', 'M5_3_Out_for_delivery_after')]),
        ('Track your order (customer)', [('Open Track order to see the courier on the map and the ETA.', 'M5_5_Live_tracking_valid'),
                                         ('When the order is delivered, click Complete to confirm and collect your points.', 'M5_5_Delivered_tracking')]),
    ],
    'M6': [
        ('Prepare an order', [('Sign in on the Kitchen tab; new tickets appear automatically.', 'M6_1_Queue_valid'),
                              ('Click Order Accepted, then Preparing, then Ready as the food is made.', 'M6_2_Preparing_valid_after'),
                              ('Ready tickets wait for the courier.', 'M6_2_Ready_valid_after')]),
        ('Cancel a ticket', [('Click Cancel ticket, type the reason and click Cancel ticket.', 'M6_3_Cancel_valid_input'),
                             ('The customer is refunded automatically.', 'M6_3_Cancel_valid_after')]),
    ],
    'M7': [
        ('Add a dish', [('Open Cafés & menu, choose the café and click Add dish.', 'M7_1_Add_before'),
                        ('Fill in the dish details, choose a photo and click Save.', 'M7_1_Add_valid_input'),
                        ('The dish appears in the menu table.', 'M7_1_Add_valid_after')]),
        ('Mark a dish sold out', [('Click Edit on the dish, set Availability to Sold out and click Save.', 'M7_3_Edit_valid_input'),
                                  ('Customers see the dish as Sold out.', 'M7_3_Customer_sold_out')]),
        ('Delete a dish', [('Click Delete on the dish and click Delete dish to confirm.', 'M7_4_Delete_confirm')]),
        ('Find food (customer)', [('Type a keyword in the search box on the home page.', 'M7_2_Home_search_valid')]),
    ],
    'M8': [
        ('Review an order (customer)', [('Open My reviews; delivered orders are under To review.', 'M8_1_To_review_before'),
                                        ('Pick the stars, write a comment and click Submit.', 'M8_1_Submit_valid_input'),
                                        ('Your review appears under My reviews; you may edit it within 24 hours.', 'M8_2_My_reviews_valid')]),
        ('Reply to or hide a review (manager)', [('Open Reviews & ratings and the review’s menu.', 'M8_4_Row_menu'),
                                                 ('Choose Reply, write the reply, pick the status and click Save.', 'M8_4_Reply_valid_input'),
                                                 ('Choose Hide review and confirm to hide an inappropriate review.', 'M8_4_Hide_confirm')]),
    ],
    'M9': [
        ('View your orders (customer)', [('Open My orders and search by order number, status or date.', 'M9_2_Search_valid'),
                                         ('Open an order to see or print the receipt.', 'M9_1_Receipt_valid_full')]),
        ('Manage bills (manager)', [('Open Bills & receipts and search for the bill.', 'M9_2_Bills_search_valid'),
                                    ('Choose Edit note / re-issue, type the note, tick Re-issue receipt and click Save.', 'M9_3_Note_valid_input'),
                                    ('Choose Archive bill on a refunded bill; use the Archived filter to restore it.', 'M9_4_Archive_valid_confirm')]),
    ],
}

# ------------------------------------------------------------------ Data dictionary
TABLE_DESC = {
    'user': 'Customer accounts.', 'user_address': 'Saved delivery addresses of customers (max 10).', 'staff': 'Staff accounts and roles.',
    'restaurant': 'Cafés on the platform.', 'restaurant_application': 'Applications from cafés that want to join.', 'food': 'Dishes on each café menu.',
    'promotion': 'Promotion codes and point rewards.', 'promotion_redemption': 'Each use of a promotion on a payment.',
    'user_voucher': 'Reward vouchers redeemed with points.', 'payment': 'Bill header for each order.', 'payment_item': 'Receipt lines (snapshot).',
    'order_tracking': 'Delivery / pickup state of each order.', 'order_tracking_item': 'Kitchen ticket per café per order.',
    'order_status_log': 'History of every status change.', 'delivery_location': 'Courier GPS points.', 'review': 'Customer ratings and reviews.',
    'chat_thread': 'Conversation per order and party.', 'chat_message': 'Messages in a chat thread.', 'contact_us': 'Contact form messages.',
    'password_resets': 'Password reset tokens.',
}

COL_DESC = {
    'User_Name': 'Unique login name', 'Password': 'Password hash (bcrypt)', 'Address': 'Legacy single address (kept for old data)',
    'Contain_number': 'Contact phone number', 'Email': 'E-mail address', 'Profile_Image': 'Profile picture file name', 'Suspend': '1 = suspended by a manager',
    'Deleted_at': 'Set when the account is deactivated (soft delete)', 'Label': 'Home / Work / Other', 'Recipient': 'Name of the person receiving',
    'Phone': 'Phone number', 'Line1': 'Street address line 1', 'Line2': 'Street address line 2', 'Latitude': 'Map latitude', 'Longitude': 'Map longitude',
    'City': 'City', 'Postcode': '5-digit postcode', 'State': 'Malaysian state', 'Is_default': '1 = default delivery address', 'Name': 'Name',
    'Role': 'Super Admin / Manager / Kitchen Staff / Courier', 'Status': 'Account or application status', 'Plate_number': 'Courier vehicle plate',
    'Assigned_Restaurant_ID': 'Café of a kitchen staff member', 'Last_login_at': 'Last sign-in time', 'Restaurant_type': 'Café category',
    'Rating': 'Star rating (café average or review 1–5)', 'Owner_Name': 'Applicant owner name', 'Reject_reason': 'Why the application was rejected',
    'Reviewed_By': 'Staff who reviewed the application', 'Reviewed_At': 'When it was reviewed', 'Food_type': 'Dish category', 'detail': 'Dish description',
    'amount': 'Price (RM)', 'Is_available': '1 = in stock, 0 = sold out', 'Code': 'Promotion code', 'Title': 'Promotion title', 'Description': 'Description',
    'Discount_percent': 'Discount 1–100 %', 'Max_redemptions': 'Total limit (null = unlimited)', 'Redemption_count': 'Times used so far',
    'Min_spend': 'Minimum subtotal (RM)', 'Points_cost': 'Points to redeem as reward (0 = normal code)', 'Per_user_limit': 'Uses per member',
    'Starts_at': 'Release date-time', 'Expires_at': 'Expiry date-time', 'Is_active': '0 = paused', 'Created_by': 'Staff who created it',
    'Discount_amount': 'Discount given (RM)', 'Redeemed_at': 'When redeemed', 'Points_spent': 'Points paid for the voucher', 'Used_at': 'When the voucher was used',
    'Used_payment_id': 'Payment that used the voucher', 'Order_type': 'Delivery or Pickup', 'Payment_type': 'Payment method', 'Payment_amount': 'Total paid (RM)',
    'Subtotal_amount': 'Subtotal before discount and SST', 'SST_amount': '6 % SST', 'Points_rule': 'Points rule applied', 'Currency': 'Currency (MYR)',
    'Payment_status': 'PENDING / PAID / FAILED / REFUNDED', 'Provider': 'Payment provider (Stripe)', 'Provider_payment_id': 'Stripe session / payment ID',
    'Paid_at': 'When payment succeeded', 'Completed_at': 'When the customer completed the order (points credited)', 'Refund_id': 'Stripe refund ID',
    'Refund_amount': 'Amount refunded', 'Refunded_at': 'Refund time', 'Billing_note': 'Manager note on the bill', 'Receipt_reissued_at': 'Receipt re-issue time',
    'Archived_at': 'Archive time (soft delete)', 'Archived_by': 'Staff who archived', 'Item_name': 'Dish name at payment time', 'Item_type': 'Dish category at payment time',
    'Unit_amount': 'Unit price at payment time', 'Quantity': 'Quantity', 'Line_total': 'Unit price × quantity', 'Sugar_level': 'Sugar option', 'Ice_level': 'Ice option',
    'Remark': 'Customer remark', 'Courier_ID': 'Assigned courier', 'Assigned_By': 'Manager who assigned', 'Order_status': 'Current order status',
    'Status_changed_at': 'Last status change', 'Ready_at': 'When all cafés were ready', 'Ready_notified_at': 'When the customer was told it is ready',
    'Code_attempts': 'Wrong pickup code attempts', 'Code_locked_until': 'Pickup code lock time', 'Delivery_Address_ID': 'Chosen delivery address',
    'Dest_Latitude': 'Destination latitude', 'Dest_Longitude': 'Destination longitude', 'Courier_Latitude': 'Latest courier latitude',
    'Courier_Longitude': 'Latest courier longitude', 'Estimated_minutes': 'ETA in minutes', 'Tracking_PIN': 'Order PIN', 'Collection_hash': 'Hash of the pickup code',
    'Item_status': 'Kitchen ticket status', 'Updated_by': 'Staff who updated', 'Log_Level': 'Order or café level', 'Changed_By': 'Staff who changed the status',
    'Note': 'Reason / note', 'Accuracy': 'GPS accuracy (m)', 'Comment': 'Review text', 'Issue_status': 'Pending / Investigating / Resolved',
    'Admin_reply': 'Manager reply', 'Replied_by': 'Staff who replied', 'Replied_at': 'Reply time', 'Is_hidden': '1 = hidden', 'Hidden_by': 'Staff who hid it',
    'Hidden_at': 'Hide time', 'Edited_at': 'Customer edit time', 'Party': 'Café or Courier', 'Driver_ID': 'Courier in the chat', 'Customer_read_id': 'Last message read by customer',
    'Staff_read_id': 'Last message read by staff', 'Last_message_at': 'Time of the last message', 'Sender': 'Customer / Staff / System', 'Staff_ID': 'Staff sender',
    'Body': 'Message text', 'Is_auto': '1 = automatic message', 'name': 'Sender name', 'phone': 'Sender phone', 'email': 'Sender e-mail', 'message': 'Message text',
    'Is_read': '1 = read by staff', 'token_hash': 'Hash of the reset token', 'expires_at': 'Token expiry', 'created_at': 'Date-time created', 'Created_at': 'Date-time created',
    'Created_At': 'Date-time created', 'Updated_at': 'Date-time last updated', 'user_id': 'Customer who asked for the reset',
}


def col_desc(table, col, is_pk):
    if is_pk:
        return 'Primary key – unique ID of the ' + TABLE_DESC.get(table, table).rstrip('.').split(' (')[0].lower()
    if col in COL_DESC:
        return COL_DESC[col]
    if col.endswith('_ID') or col.endswith('_id'):
        return 'Reference to ' + col[:-3].replace('_', ' ').lower()
    return col.replace('_', ' ').capitalize()
