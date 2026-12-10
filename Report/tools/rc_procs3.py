# -*- coding: utf-8 -*-
"""Processes of Modules 7-9 (Ong Keng Jin)."""
from rc_procs1 import S, T

P7 = [
    dict(id='7.1', name='Add Food Item', crud='Create', ad='AD_M7_1_Add_Food_Item',
         fr='The system shall let a manager add a dish to a café with a name, category, price, description, availability and photo.',
         desc=['The manager opens Cafés & menu, picks a café and clicks Add dish, then enters the name, category, price, description and availability and '
               'chooses a photo. On Save the system validates the input: the name is required, the category must be one from the list, the price must be '
               'between RM0.10 and RM9999 and a photo is required for a new dish.',
               'Valid input is then checked for a duplicate name inside the same café (“This café already has a dish with this name.”). Any error is highlighted and '
               'the manager corrects the form. Otherwise the Food row is inserted, the photo is saved in the café’s folder and the menu table is refreshed.'],
         tests=[
             T('Invalid', 'Missing details', 'Name: (empty)\nCategory: (none)\nPrice: 0\nPhoto: (none)',
               'Not added. “Enter the dish name.”, “Pick a category.”, “Price between RM0.10 and RM9999.”, “Add a photo of the dish.”',
               [S('M7_1_Add_before', 'Add dish form', 'The empty Add dish dialog for 95 Degres Art Cafe.'),
                S('M7_1_Add_invalid_input', 'Invalid dish data', 'No name, no category, a price of 0 and no photo.'),
                S('M7_1_Add_invalid_after', 'Dish errors shown', 'Each invalid field shows its message and nothing is saved.')]),
             T('Invalid', 'Duplicate dish name', 'Name: 95 Cafe bandung Latte (already on this café’s menu); Beverage; RM9.90; photo chosen',
               'Not added. “This café already has a dish with this name.”',
               [S('M7_1_Add_duplicate_after', 'Duplicate name rejected', 'The café already sells a dish with this name, so the form refuses it.')]),
             T('Valid', 'New dish', 'Name: Report Test Latte; Beverage; RM9.90; “Rose syrup latte with oat milk (report test dish).”; In stock; photo chosen',
               'Added; toast “Dish added”; the dish appears in the menu table.',
               [S('M7_1_Add_valid_input', 'Valid dish data', 'All fields are filled and a photo is chosen.'),
                S('M7_1_Add_valid_after', 'Dish added', 'The new dish is listed in the café’s menu table with its photo and price.')]),
         ]),
    dict(id='7.2', name='Browse & Search Menu', crud='Retrieve', ad='AD_M7_2_Browse_and_Search_Menu',
         fr='The system shall let customers browse cafés and dishes and search by keyword, and let managers filter a café’s menu table.',
         desc=['The customer opens Home or a café page, or types in the search box. The system finds the cafés and dishes that match the keyword and category. '
               'If nothing matches, the empty-state message is shown and the customer can search again.',
               'Matching dishes are shown grouped by category with photo and price. Sold-out dishes are marked and their Add button is disabled, so a customer '
               'cannot order them. Managers have the same keyword filter on the menu table in Cafés & menu.'],
         tests=[
             T('Valid', 'Customer home and search', 'Open Home; search: latte', 'Cafés shown; search returns cafés serving latte.',
               [S('M7_2_Home_valid', 'Customer home', 'The home page with the café list, ratings and categories.'),
                S('M7_2_Home_search_valid', 'Search result', 'Only cafés with dishes matching “latte” remain.')]),
             T('Invalid', 'Search with no match', 'Search: zzzzqq', 'Empty state – no café or dish matches.',
               [S('M7_2_Home_search_no_match', 'No match', 'Nothing matches “zzzzqq”, so the empty-state message is shown.')]),
             T('Valid', 'Manager filters the menu table', 'Cafés & menu → 95 Degres Art Cafe; filter: latte', 'Only latte dishes in the table.',
               [S('M7_2_Admin_menu_valid', 'Café menu table', 'The manager’s menu table with category, price and availability.'),
                S('M7_2_Admin_filter_valid', 'Filtered menu table', 'Only dishes containing “latte” are listed.')]),
             T('Invalid', 'Manager filter with no match', 'Filter: zzzz', 'Empty table message.',
               [S('M7_2_Admin_filter_no_match', 'No dish matches the filter', 'No dish name contains “zzzz”.')]),
         ]),
    dict(id='7.3', name='Edit Food Item & Availability', crud='Update', ad='AD_M7_3_Edit_Food_Item_and_Availability',
         fr='The system shall let a manager edit a dish and set its availability to In stock or Sold out.',
         desc=['The manager clicks Edit on a dish, changes the details or sets Availability to In stock or Sold out, and clicks Save. The system validates the '
               'fields again and checks that the availability is one of the two allowed values (“Pick In stock or Sold out.”) and that the name is still unique.',
               'Errors are highlighted for correction. Otherwise the Food row is updated (the photo file is renamed if the dish name changed) and the table shows the '
               'new availability pill. A Sold-out dish stays on the menu but customers cannot add it to the cart.'],
         tests=[
             T('Invalid', 'Negative price', 'Dish: Report Test Latte; Price: -5', 'Not saved. “Price between RM0.10 and RM9999.”',
               [S('M7_3_Edit_invalid_input', 'Negative price typed', 'The Edit dish dialog with a price of -5.'),
                S('M7_3_Edit_invalid_after', 'Price error shown', 'The price is outlined in red with its message and the dish is unchanged.')]),
             T('Valid', 'New price and Sold out', 'Price: 10.50; Availability: Sold out', 'Saved; table shows RM10.50 and Sold out.',
               [S('M7_3_Edit_valid_input', 'Valid changes', 'A new price and Sold out are chosen.'),
                S('M7_3_Edit_valid_after', 'Dish updated', 'The row shows the new price and the Sold out pill.'),
                S('M7_3_Customer_sold_out', 'Customer sees Sold out', 'On the café page the dish is marked Sold out and cannot be added to the cart.')]),
         ]),
    dict(id='7.4', name='Delete Food Item', crud='Delete', ad='AD_M7_4_Delete_Food_Item',
         fr='The system shall let a manager delete a dish after confirming, while past receipts keep the dish name and price.',
         desc=['The manager clicks Delete on a dish and is asked to confirm. Cancel ends the activity with no change.',
               'On confirm the Food row is deleted. Payment_Item lines that pointed to the dish have their Food_ID set to null, but they keep their own copy of '
               'the dish name and price, so old receipts still show what was bought. The menu table is then refreshed.'],
         tests=[
             T('Invalid', 'Cancel the delete', 'Delete Report Test Latte, then Cancel', 'Dish not deleted.',
               [S('M7_4_Delete_confirm', 'Delete dish confirmation', 'The dialog warns that the dish will be removed from the menu.'),
                S('M7_4_Delete_cancel_after', 'Delete cancelled', 'After Cancel the dish is still in the table.')]),
             T('Valid', 'Confirm the delete', 'Delete Report Test Latte, then Delete dish', 'Deleted; toast confirms; row removed.',
               [S('M7_4_Delete_valid_after', 'Dish deleted', 'The dish is gone from the menu table and the toast confirms the delete.')]),
         ]),
]

P8 = [
    dict(id='8.1', name='Submit Rating & Review', crud='Create', ad='AD_M8_1_Submit_Rating_and_Review',
         fr='The system shall let a customer rate a delivered order once with 1–5 stars and a comment of 10–1000 characters.',
         desc=['The customer opens a delivered order and clicks Rate this order, picks 1–5 stars and writes a comment, then clicks Submit. The system first checks '
               'that the order belongs to the customer, is delivered and has not been reviewed yet (“You have already reviewed this order.”).',
               'It then validates the rating (1–5) and the comment (10–1000 characters) and highlights any error. A valid review is inserted with issue status '
               'Pending, the café rating is recalculated (process 8.5) and the review appears on the order.'],
         tests=[
             T('Invalid', 'No stars and short comment', 'Rating: (none)\nComment: bad', 'Not saved. “Choose 1 to 5 stars.”, “Please write at least 10 characters.”',
               [S('M8_1_To_review_before', 'Orders to review', 'The delivered order is waiting for a rating.'),
                S('M8_1_Submit_invalid_input', 'Invalid review', 'No star is selected and the comment is only 3 characters.'),
                S('M8_1_Submit_invalid_after', 'Review errors shown', 'Both messages are shown and the review is not saved.')]),
             T('Valid', 'Five-star review', 'Rating: 5\nComment: Lovely rose latte, still cold when it arrived and the packaging was neat. Will order again!',
               'Saved; toast “Thanks for your review”; the review is shown on the order.',
               [S('M8_1_Submit_valid_input', 'Valid review', 'Five stars and a full comment.'),
                S('M8_1_Submit_valid_after', 'Review submitted', 'The review is saved and the café rating is updated.')]),
         ]),
    dict(id='8.2', name='View Reviews', crud='Retrieve', ad='AD_M8_2_View_Reviews',
         fr='The system shall show customers their own reviews and replies, and managers all reviews with statistics and filters.',
         desc=['A customer opens My reviews and a manager opens Reviews & ratings. For a customer the system loads that customer’s reviews with the café’s reply; '
               'for a manager it loads all reviews with the statistics (average rating, open issues and hidden reviews).',
               'The manager can filter by rating, status, café or keyword. Matching reviews are shown, or the empty state if none match. Guests cannot open the '
               'review pages and are sent to the sign-in page.'],
         tests=[
             T('Valid', 'Customer views own reviews', 'report_tester opens My reviews', 'Own review listed with stars, comment and status.',
               [S('M8_2_My_reviews_valid', 'My reviews', 'The customer’s review with the stars, comment and café.')]),
             T('Valid', 'Manager views and searches reviews', 'Reviews & ratings; search: report_tester', 'Statistics and matching reviews shown.',
               [S('M8_4_Admin_reviews_valid', 'Reviews & ratings', 'All reviews with average rating, open issues and hidden counts.'),
                S('M8_4_Admin_search_valid', 'Review search', 'Only the test customer’s review matches the search.')]),
             T('Invalid', 'Guest opens My reviews', 'Not signed in', 'Redirected to the Sign in page.',
               [S('M8_2_Reviews_signed_out_invalid', 'Sign in required', 'Reviews are personal, so a guest is sent to the sign-in page.')]),
         ]),
    dict(id='8.3', name='Edit Review / Reply & Set Status', crud='Update', ad='AD_M8_3_Edit_Review_or_Reply_and_Set_Status',
         fr='The system shall let a customer edit their review within 24 hours, and a manager reply to a review and set its issue status.',
         desc=['A customer may edit the stars and comment of a review within 24 hours of posting, as long as it is not hidden (“The 24-hour edit window has '
               'passed.”). The new rating and comment are validated, the review is updated and the café rating is recalculated.',
               'A manager writes a reply and picks the issue status Pending, Investigating or Resolved. The reply must be 1–1000 characters (“Write a reply for '
               'the customer.”) and the status must be valid. The reply, who replied, when and the status are saved, and the review card is refreshed.'],
         tests=[
             T('Invalid', 'Customer edit with short comment', 'Comment: short', 'Not saved. “Please write at least 10 characters.”',
               [S('M8_3_Edit_invalid_after', 'Edit error', 'The comment is too short, so the edit is refused.')]),
             T('Valid', 'Customer changes to four stars', 'Rating: 4\nComment: Lovely rose latte and neat packaging, but the delivery took a little longer than the estimate.',
               'Saved; review shows 4 stars; café rating recalculated.',
               [S('M8_3_Edit_valid_input', 'Edited review', 'Four stars and a longer comment.'),
                S('M8_3_Edit_valid_after', 'Review updated', 'The review now shows 4 stars and the new comment.')]),
             T('Invalid', 'Manager reply left empty', 'Reply: (empty)', 'Not saved. “Write a reply for the customer.”',
               [S('M8_4_Row_menu', 'Review actions menu', 'The manager opens the menu of the review to reply.'),
                S('M8_4_Reply_invalid_after', 'Reply error', 'An empty reply is refused.')]),
             T('Valid', 'Manager replies and sets Investigating', 'Reply: Thanks for the feedback! We have asked the café to pack faster during peak hours.\nStatus: Investigating',
               'Saved; the reply and status Investigating are shown.',
               [S('M8_4_Reply_valid_input', 'Reply typed', 'A reply and the status Investigating are entered.'),
                S('M8_4_Reply_valid_after', 'Reply saved', 'The review shows the reply and the Investigating status.')]),
         ]),
    dict(id='8.4', name='Hide / Restore Review', crud='Delete', ad='AD_M8_4_Hide_or_Restore_Review',
         fr='The system shall let a manager hide an inappropriate review (soft delete) and restore it later.',
         desc=['The manager clicks Hide or Restore on a review and confirms. Cancel leaves the review unchanged.',
               'Hide sets Is_hidden = 1 and records who hid it and when; Restore sets Is_hidden = 0 and clears those fields. Hidden reviews are not shown to '
               'customers and are left out of the café rating, which is recalculated (process 8.5). The review list and statistics are then refreshed.'],
         tests=[
             T('Invalid', 'Hide cancelled', 'Click Hide review, then Cancel', 'Review stays visible; nothing changes.',
               [S('M8_4_Hide_confirm', 'Hide confirmation', 'The manager must confirm before a review is hidden; pressing Cancel closes the dialog and the review stays visible.')]),
             T('Valid', 'Hide the review', 'Hide review by report_tester', 'Hidden; status shows Hidden; hidden count increases.',
               [S('M8_4_Hide_valid_after', 'Review hidden', 'The review is marked Hidden and is no longer shown to customers.')]),
             T('Valid', 'Restore the review', 'Restore review', 'Visible again.',
               [S('M8_4_Restore_valid_after', 'Review restored', 'The review is visible again.')]),
         ]),
    dict(id='8.5', name='Recalculate Café Rating (Unique Feature)', crud='Unique', ad='AD_M8_5_Unique_Recalculate_Cafe_Rating',
         fr='The system shall recalculate a café’s average rating automatically whenever a review is submitted, edited, hidden or restored.',
         desc=['This is Ong Keng Jin’s unique feature. Each time a review is submitted, edited, hidden or restored, the system checks that the review is linked to a '
               'café, then counts the visible reviews of that café and averages their stars.',
               'If there is at least one visible review, the average is rounded to 2 decimals and saved in Restaurant.Rating; café cards, menus and the ranking then '
               'show the new rating. If no visible review is left (for example the only review was hidden) the current rating is kept, so a café never drops to 0.'],
         tests=[
             T('Valid', 'Rating follows a new / edited review', 'Before: 95 Degres Art Cafe 4.8; review submitted (5★) then edited to 4★',
               'Rating recalculated from visible reviews: 4.0.',
               [S('M8_5_Rating_before', 'Rating before', 'The café rating before the review is 4.8.'),
                S('M8_5_Rating_after', 'Rating after', 'After the only visible review is edited to 4 stars the café shows 4.0.')]),
             T('Invalid', 'No visible review left', 'Hide the only review', 'Rating is not reset to 0; it stays 4.0.',
               [S('M8_5_Rating_after_hide', 'Rating kept', 'With no visible review left the system keeps the last rating instead of showing 0.')]),
         ]),
]

P9 = [
    dict(id='9.1', name='Generate Receipt Snapshot', crud='Create', ad='AD_M9_1_Generate_Receipt_Snapshot',
         fr='The system shall create a bill (Payment header and Payment_Item lines) that keeps a copy of names and prices when payment succeeds.',
         desc=['When the customer finishes paying, the system waits for Stripe to confirm the payment. If it is not confirmed, no bill is created and the customer '
               'returns to the cart.',
               'When confirmed, the Payment header is inserted with subtotal, discount, SST, total and the Stripe payment ID, and each cart line is copied into '
               'Payment_Item with the dish name, type, unit price, quantity and options. Because these are copies, later menu changes never alter the receipt. The '
               'receipt is shown on the success page and can be viewed or printed.'],
         tests=[
             T('Valid', 'Receipt after payment', 'Order #41 paid', 'Receipt shows items, options, subtotal, discount, SST, total and payment ID.',
               [S('M9_1_Receipt_valid_full', 'Customer receipt', 'The full receipt on the order success page.'),
                S('M9_1_Admin_receipt_valid', 'Receipt seen by manager', 'The manager sees the same snapshot from Bills & receipts.')]),
             T('Invalid', 'Payment declined', 'Card 4000 0000 0000 0002', 'No bill created.',
               [S('M4_5_Pay_invalid_after', 'No receipt for a declined card', 'Stripe declined the card, so no Payment or Payment_Item rows exist.')]),
         ]),
    dict(id='9.2', name='Search & View Bills', crud='Retrieve', ad='AD_M9_2_Search_and_View_Bills',
         fr='The system shall let customers search their order history and managers search all bills by ID, name, status and date range.',
         desc=['The customer opens My orders and the manager opens Bills & receipts; the system lists the non-archived bills, newest first. The user can enter an '
               'order ID or name, a status and a date range.',
               'If the end date is before the start date the message “The end date is before the start date.” is shown. Otherwise the matching bills and their count '
               'are shown, or “No orders match.” if there are none. Opening a bill shows the receipt with items and totals.'],
         tests=[
             T('Valid', 'Customer order history and search', 'My orders; search: 41', 'Order #41 found.',
               [S('M9_2_Orders_valid', 'My orders', 'The customer’s order history with status and totals.'),
                S('M9_2_Search_valid', 'Search by order ID', 'Searching 41 shows only order #41.')]),
             T('Invalid', 'No match / wrong date range', 'Search: zzzz; then From 31-12-2026, To 01-12-2026',
               '“No orders match.” / “The end date is before the start date.”',
               [S('M9_2_Search_no_match', 'No order matches', 'Nothing matches “zzzz”.'),
                S('M9_2_Date_invalid_after', 'Invalid date range', 'The end date is before the start date, so the filter shows the error.')]),
             T('Valid', 'Manager bills and search', 'Bills & receipts; search: report', 'Bills of the test customer listed.',
               [S('M9_2_Bills_valid', 'Bills & receipts', 'All bills with status, totals and statistics.'),
                S('M9_2_Bills_search_valid', 'Bill search', 'Only bills matching “report”.')]),
             T('Invalid', 'Manager wrong date range', 'From 31-12-2026, To 01-12-2026', '“The end date is before the start date.”',
               [S('M9_2_Bills_date_invalid_after', 'Invalid date range', 'The manager’s date filter shows the same error.')]),
         ]),
    dict(id='9.3', name='Update Billing Note / Re-issue Receipt', crud='Update', ad='AD_M9_3_Update_Billing_Note_or_Reissue',
         fr='The system shall let a manager add a billing note to a bill and re-issue the receipt of a paid bill.',
         desc=['The manager chooses Edit note / re-issue receipt on a bill, types a note and/or ticks Re-issue receipt and saves. The note must be empty or 3–255 '
               'characters (“Write at least 3 characters, or leave it empty.”), and only a paid bill can be re-issued.',
               'If nothing changed the system says so. Otherwise Billing_note and Receipt_reissued_at are saved and “Bill updated (and receipt re-issued).” is shown.'],
         tests=[
             T('Invalid', 'Note too short', 'Bill #41; Note: ab', 'Not saved. “Write at least 3 characters, or leave it empty.”',
               [S('M9_3_Row_menu', 'Bill actions menu', 'The menu offers View receipt, Edit note / re-issue and Archive.'),
                S('M9_3_Note_invalid_after', 'Note error', 'The two-character note is refused.')]),
             T('Valid', 'Note and re-issue', 'Note: Customer asked for the company name on the receipt; Re-issue: ticked', 'Saved; “Bill updated and receipt re-issued.”',
               [S('M9_3_Note_valid_input', 'Valid note', 'A note is typed and Re-issue receipt is ticked.'),
                S('M9_3_Note_valid_after', 'Bill updated', 'The note is saved and the re-issue time is recorded.')]),
         ]),
    dict(id='9.4', name='Archive / Restore Bill', crud='Delete', ad='AD_M9_4_Archive_or_Restore_Bill',
         fr='The system shall let a manager archive (soft delete) refunded / failed bills or bills older than one year, and restore them.',
         desc=['To archive, the manager chooses Archive and confirms. The system allows it only for refunded or failed bills, or bills older than one year, because '
               'recent paid bills are still needed for accounting; otherwise it shows “Only refunded or failed bills, or bills older than 1 year, can be archived.”',
               'Archiving sets Archived_at and Archived_by and hides the bill from the customer’s history. To restore, the manager opens the Archived filter and '
               'chooses Restore, which clears both fields. The list and statistics are refreshed.'],
         tests=[
             T('Invalid', 'Archive a recent paid bill', 'Bill #41 (PAID, this month)', 'Not archived. “Only refunded or failed bills, or bills older than 1 year, can be archived.”',
               [S('M9_4_Archive_paid_confirm', 'Archive confirmation', 'The manager tries to archive the paid bill #41.'),
                S('M9_4_Archive_invalid_after', 'Archive refused', 'The bill is recent and paid, so it cannot be archived.')]),
             T('Valid', 'Archive a refunded bill', 'Bill #43 (REFUNDED)', 'Archived; bill moves to the Archived list.',
               [S('M9_4_Archive_valid_confirm', 'Archive refunded bill', 'The refunded bill #43 is chosen for archiving.'),
                S('M9_4_Archive_valid_after', 'Bill archived', 'The bill leaves the main list.'),
                S('M9_4_Archived_list', 'Archived filter', 'The archived bill is shown under the Archived filter.')]),
             T('Valid', 'Restore the bill', 'Restore bill #43', 'Restored to the main list.',
               [S('M9_4_Restore_valid_after', 'Bill restored', 'The bill is active again.')]),
         ]),
]
