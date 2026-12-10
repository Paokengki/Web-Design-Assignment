# -*- coding: utf-8 -*-
"""Processes of Modules 4-6 (Khoo Zong Zhe)."""
from rc_procs1 import S, T

P4 = [
    dict(id='4.1', name='Add Item to Cart', crud='Create', ad='AD_M4_1_Add_Item_to_Cart',
         fr='The system shall let a customer add an in-stock dish to the cart with a quantity, drink options (sugar / ice) and a remark.',
         desc=['The customer opens a café menu, clicks a dish and chooses the quantity, the sugar and ice level for drinks and an optional remark, then clicks '
               'Add to cart. The system looks the dish up in the Food table again, because the menu may have changed since the page was opened.',
               'If the dish was removed the customer sees “That item is no longer on the menu.”; if it is marked Sold out the customer sees “Sorry, X is sold '
               'out right now.” and the activity ends. Otherwise, when the same dish with the same options is already in the cart that line’s quantity is '
               'increased (never above 20); if not, a new cart line is added to the session. The cart badge is updated and “Added to cart” is shown.'],
         tests=[
             T('Invalid', 'Add a sold-out dish', 'Dish: Report Test Latte (Availability = Sold out)\nQuantity: 1',
               'Not added. “Sorry, Report Test Latte is sold out right now.”',
               [S('M4_1_Add_invalid_input', 'Sold-out dish selected', 'The dish dialog of a dish that the manager has marked Sold out.'),
                S('M4_1_Add_invalid_after', 'Sold-out message', 'The dish is not added and the customer is told it is sold out.')]),
             T('Valid', 'Add an in-stock drink', 'Dish: 95 Cafe bandung Latte; Quantity: 2; Sugar normal, Ice normal',
               'Added. Toast “Added to cart”; badge count increases.',
               [S('M4_1_Add_valid_input', 'Dish options chosen', 'Quantity 2 with the default sugar and ice levels.'),
                S('M4_1_Add_valid_after', 'Dish added to cart', 'The success toast is shown and the cart badge shows the new number of items.')]),
         ]),
    dict(id='4.2', name='View Cart Summary', crud='Retrieve', ad='AD_M4_2_View_Cart_Summary',
         fr='The system shall show the cart lines with up-to-date prices, the subtotal, voucher discount, 6% SST and the total.',
         desc=['When the cart is opened the system re-prices every line from the Food table and drops any dish that was removed or sold out, so the customer '
               'never pays an old price. If the cart is empty the empty-cart message is shown and the activity ends.',
               'Otherwise the lines, subtotal, discount, SST and total are displayed. The customer may type a voucher code or pick one of their voucher cards; the '
               'system checks that the code exists, is active, is within its dates, meets the minimum spend, still has stock and has not been used too many times '
               'by this customer. A failed check shows the reason (for example “Spend at least RM20.00 to use this voucher.”); a valid code is saved in the '
               'session and the totals are recalculated.'],
         tests=[
             T('Valid', 'View a cart with two dishes', 'Cart: 95 Cafe bandung Latte ×2, 95 Face watermelon Lychee Waffle ×1',
               'Lines, prices and subtotal shown.',
               [S('M4_2_Cart_view_valid', 'Cart drawer', 'Both lines with their options, quantity buttons, prices and the subtotal.')]),
             T('Invalid', 'Open an empty cart', 'Cart with no items', 'Empty-cart message; Checkout not possible.',
               [S('M4_2_Cart_empty_invalid', 'Empty cart', 'With no items the cart shows the empty-cart message and there is nothing to check out.')]),
             T('Valid', 'Apply a voucher', 'Voucher: WELCOME15 (15% off)', 'Voucher accepted; 15% discount shown in the totals.',
               [S('M4_5_Checkout_voucher_applied', 'Voucher applied', 'The WELCOME15 card is selected and the discount line is added to the summary.')]),
         ]),
    dict(id='4.3', name='Update Item Quantity', crud='Update', ad='AD_M4_3_Update_Item_Quantity',
         fr='The system shall let a customer change the quantity of a cart line between 1 and 20; setting it to 0 removes the line.',
         desc=['The customer presses + or − on a cart line. The system finds the line by its cart ID; if it is no longer in the cart (for example it was removed in '
               'another tab) the customer sees “That item is no longer in your cart.”',
               'If the new quantity is 0 the line is removed. Otherwise the quantity is set, capped at the maximum of 20 so a single line cannot be abused, and the '
               'cart totals are recalculated and shown again.'],
         tests=[
             T('Valid', 'Increase a quantity', 'Press + on 95 Cafe bandung Latte (2 → 3)', 'Quantity 3; subtotal recalculated.',
               [S('M4_3_Qty_increase_after', 'Quantity increased', 'The line now shows 3 and the subtotal has increased.')]),
             T('Invalid', 'Go above the maximum', 'Press + when the quantity is already 20', 'Quantity stays at 20 (the limit).',
               [S('M4_3_Qty_limit_invalid_input', 'Quantity at the limit', 'The line is at the maximum quantity of 20.'),
                S('M4_3_Qty_limit_invalid_after', 'Limit enforced', 'Pressing + again does not go above 20; the quantity is capped.')]),
         ]),
    dict(id='4.4', name='Remove Item / Clear Cart', crud='Delete', ad='AD_M4_4_Remove_Item_or_Clear_Cart',
         fr='The system shall let a customer remove one cart line or clear the whole cart after confirming.',
         desc=['The customer either removes one line (pressing − at quantity 1, or Remove) or clicks Clear cart. Removing a line deletes it from the session cart '
               'straight away.',
               'Clear cart asks for confirmation first. Cancel keeps the cart unchanged; confirming empties the cart and forgets the applied voucher. In both cases '
               'the totals are recalculated and the cart is refreshed.'],
         tests=[
             T('Valid', 'Remove one line', 'Press − on 95 Face watermelon Lychee Waffle (quantity 1)', 'Line removed; subtotal updated.',
               [S('M4_4_Remove_line_after', 'Line removed', 'The waffle line is gone and only the latte remains.')]),
             T('Invalid', 'Cancel Clear cart', 'Click Clear cart, then Cancel', 'Cart unchanged.',
               [S('M4_4_Clear_confirm', 'Clear cart confirmation', 'The customer is asked to confirm clearing the cart.'),
                S('M4_4_Clear_cancel_after', 'Clear cancelled', 'After Cancel the cart still contains its items.')]),
         ]),
    dict(id='4.5', name='Check Out & Place Order', crud='Create', ad='AD_M4_5_Check_Out_and_Place_Order',
         fr='The system shall let a signed-in customer choose delivery or pickup and an address, pay by card through Stripe and place the order.',
         desc=['The customer clicks Checkout and chooses Delivery or Pickup and an address. The system checks that the customer is signed in and the cart is not '
               'empty; otherwise it asks the customer to sign in or shows the empty cart. It then re-checks prices and the voucher and creates a Stripe Checkout '
               'session with the final lines, SST and discount.',
               'The customer pays on the Stripe page. If the payment fails or is cancelled nothing is saved and the customer returns to the checkout with “Payment '
               'cancelled — nothing was charged.” When Stripe confirms the payment the system inserts the Payment header and Payment_Item lines (the receipt snapshot), records the '
               'voucher use, creates the Order_Tracking row with status Pending (which generates the kitchen tickets), empties the cart and shows the order '
               'success page.'],
         tests=[
             T('Valid', 'Checkout page', 'Cart: 95 Cafe bandung Latte; Delivery to Home address', 'Order summary, address and vouchers shown.',
               [S('M4_5_Checkout_before', 'Checkout page', 'Delivery / pickup choice, saved address, voucher cards and the order summary.'),
                S('M4_5_Checkout_valid_input', 'Checkout ready to pay', 'Delivery address and voucher chosen; the total is ready to pay.'),
                S('M4_5_Stripe_page', 'Stripe payment page', 'The customer is sent to the Stripe sandbox page with the same items, SST and discount.')]),
             T('Invalid', 'Card declined', 'Card: 4000 0000 0000 0002 (Stripe test card that is always declined)\nExpiry 12/34, CVC 123',
               'Payment refused: “Your card was declined. Try another card.” No order is created.',
               [S('M4_5_Pay_invalid_input', 'Declined test card entered', 'The Stripe test card that always fails is typed in.'),
                S('M4_5_Pay_invalid_after', 'Card declined', 'Stripe refuses the card, so no Payment or order row is created.')]),
             T('Valid', 'Successful card payment', 'Card: 4242 4242 4242 4242, Expiry 12/34, CVC 123, Name: Report Tester',
               'Payment succeeded; order #41 placed (RM53.60); success page with receipt; cart emptied.',
               [S('M4_5_Pay_valid_input', 'Valid test card entered', 'The Stripe success test card is typed in.'),
                S('M4_5_Pay_valid_after', 'Order placed', 'The order success page shows the order number, the receipt and the points that will be earned.')]),
         ]),
]

P5 = [
    dict(id='5.1', name='Assign Courier', crud='Create', ad='AD_M5_1_Assign_Courier_to_Order',
         fr='The system shall let a manager assign an available courier to an order that every café has marked ready.',
         desc=['The manager opens Live Orders and clicks Assign Courier on an order in the Ready for Pickup tab. The system lists the active couriers who are '
               'not on another delivery, and the manager picks one.',
               'The system checks that every café in the order has marked its ticket Ready and that the chosen courier is still available; otherwise the reason is '
               'shown (for example “Selected courier is not available.”). When both checks pass, Courier_ID, Assigned_By and the status Assigned are saved, an '
               'Order_Status_Log row is written, the customer is notified and “Courier assigned to Order #N.” is shown. Orders that are not yet ready never appear '
               'in the Ready for Pickup list, so they cannot be assigned.'],
         tests=[
             T('Valid', 'Assign a courier to a ready order', 'Order #44 (Ready); courier: Report Driver (RPT 1234)',
               'Assigned; toast “Courier assigned to Order #44.”; order moves to Active Deliveries.',
               [S('M5_1_Assign_modal', 'Choose a courier', 'The Assign Courier dialog lists the available couriers with their phone and plate number.'),
                S('M5_1_Assign_valid_after', 'Courier assigned', 'The order leaves the Ready for Pickup list and the toast confirms the assignment.')]),
             T('Invalid', 'Order still being prepared', 'Order whose kitchen ticket is not Ready', 'Order is not offered for assignment (not in the Ready list).',
               [S('M5_2_Ready_list_valid', 'Only ready orders are listed', 'Only orders that every café has marked Ready are shown with an Assign Courier button.')]),
         ]),
    dict(id='5.2', name='View Delivery Details', crud='Retrieve', ad='AD_M5_2_View_Delivery_Details',
         fr='The system shall show couriers their assigned deliveries and managers the ready orders and active deliveries, with address, items and status.',
         desc=['A courier opens My Deliveries and a manager opens Live Orders. The system checks the role: for a courier it loads only the orders assigned to that '
               'courier; for a manager it loads the orders ready for pickup and all active deliveries.',
               'If there are no orders the empty state is shown. Otherwise each card shows the customer, phone, address, items, status and pickup PIN, and the user '
               'reads the delivery details. Staff who are not signed in are sent to the staff sign-in page.'],
         tests=[
             T('Valid', 'Manager views orders', 'Manager opens Live Orders → Ready for Pickup and Active Deliveries',
               'Ready orders and active deliveries listed with details.',
               [S('M5_2_Ready_list_valid', 'Ready for Pickup tab', 'Orders waiting for a courier, with café, total and address.'),
                S('M5_2_Active_valid', 'Active Deliveries tab', 'Orders that already have a courier, with the courier, address and customer phone.')]),
             T('Valid', 'Courier views own deliveries', 'Courier report.driver@cafedash.test opens My Deliveries', 'Only this courier’s deliveries are listed.',
               [S('M5_3_Courier_list_valid', 'Courier deliveries', 'The courier sees the assigned order with the customer, address and the next action.')]),
             T('Invalid', 'Not signed in', 'Open the courier page without signing in', 'Redirected to the courier sign-in page.',
               [S('M5_3_Courier_access_invalid', 'Courier sign-in required', 'Without a staff session the delivery list is not shown; the sign-in page appears.')]),
         ]),
    dict(id='5.3', name='Update Delivery Progress', crud='Update', ad='AD_M5_3_Update_Delivery_Progress',
         fr='The system shall let the assigned courier move an order to Out for Delivery and then Delivered, sharing GPS while delivering.',
         desc=['The courier clicks Out for Delivery or Delivered on an assigned order. The system checks that the order is assigned to this courier (“You are not '
               'assigned to this delivery.”) and that the new status is the allowed next step (“Cannot change from X to Y.”).',
               'When both checks pass, Order_Tracking is updated with the new status and time and an Order_Status_Log row is written. While the order is Out for '
               'Delivery the courier can switch on GPS so the location is saved to Delivery_Location for the customer’s map. The card is refreshed and a success '
               'message is shown.'],
         tests=[
             T('Valid', 'Start GPS and go out for delivery', 'Courier clicks Start GPS, then Out for Delivery on order #44', 'Status Out for Delivery; GPS sharing on.',
               [S('M5_3_GPS_on_valid', 'GPS sharing switched on', 'The courier’s location is being sent to the system.'),
                S('M5_3_Out_for_delivery_after', 'Out for Delivery', 'The order card now shows Out for Delivery and offers the Delivered button.')]),
             T('Valid', 'Mark delivered', 'Click Delivered on order #44', 'Status Delivered; order leaves the courier’s active list.',
               [S('M5_3_Delivered_after', 'Delivered', 'The delivery is finished, so the courier’s active list is empty.')]),
             T('Invalid', 'Update without being signed in as the courier', 'Open the courier page without a courier session', 'No update possible; sign-in page shown.',
               [S('M5_3_Courier_access_invalid', 'Courier access refused', 'Only the signed-in assigned courier can change the delivery status.')]),
         ]),
    dict(id='5.4', name='Remove / Reassign Courier', crud='Delete', ad='AD_M5_4_Remove_or_Reassign_Courier',
         fr='The system shall let a manager remove the courier from an Assigned order with a reason, returning it to Ready for Pickup, or reassign another courier.',
         desc=['The manager clicks Remove Courier or Reassign Courier on an order that is Assigned and types a reason. The reason must be 5–200 characters '
               '(“Give a reason of at least 5 characters.”), and the order must still be Assigned and not yet out for delivery.',
               'When valid, the courier is cleared, the order goes back to Ready for Pickup and the reason is kept in Order_Status_Log; the manager sees “Courier X '
               'removed. Order #N is back in Ready for Pickup.” For Reassign, the Assign Courier dialog then opens straight away so a new courier can be picked.'],
         tests=[
             T('Invalid', 'Reason too short', 'Order #41; Reason: x', 'Not removed. Server returns “Give a reason of at least 5 characters.”; order stays Courier Assigned.',
               [S('M5_4_Remove_invalid_input', 'One-letter reason', 'The Remove courier dialog with the reason “x”.'),
                S('M5_4_Remove_invalid_after', 'Courier kept', 'The removal is refused, so order #41 still shows Courier Assigned.')]),
             T('Valid', 'Remove the courier', 'Reason: Driver unavailable today', 'Courier removed; order back in Ready for Pickup.',
               [S('M5_4_Remove_valid_input', 'Valid reason', 'A clear reason is typed for removing the courier.'),
                S('M5_4_Remove_valid_after', 'Courier removed', 'The order is back in the Ready for Pickup list and the toast confirms it.')]),
             T('Valid', 'Reassign the courier', 'Reason: Driver swapped shift; new courier picked', 'Old courier removed, new courier assigned.',
               [S('M5_4_Reassign_input', 'Reassign with reason', 'The manager gives a reason and chooses Remove & pick new courier.'),
                S('M5_4_Reassign_valid_after', 'Courier reassigned', 'The order is in Active Deliveries again with the newly chosen courier.')]),
         ]),
    dict(id='5.5', name='Show Live Delivery Tracking (Unique Feature)', crud='Unique', ad='AD_M5_5_Unique_Live_Delivery_Tracking',
         fr='The system shall show the customer a live map of the courier’s position with an estimated arrival time (ETA) and a status timeline.',
         desc=['This is Khoo Zong Zhe’s unique feature. The customer opens Track order; the system first checks that the order belongs to this customer, '
               'otherwise “Order not found.” is shown. It loads the status, the café position and the delivery address position.',
               'When the order is Out for Delivery the latest courier position is read from Delivery_Location and the remaining minutes are estimated from the '
               'distance. The page draws an OpenStreetMap (Leaflet) map with café, courier and home markers, the status timeline and the ETA, and polls the server '
               'every few seconds so the courier marker moves. Polling stops when the order is Delivered or Cancelled; the customer then completes the order, '
               'which credits the loyalty points.'],
         tests=[
             T('Valid', 'Track an order out for delivery', 'Order #44, courier GPS on', 'Map with café, courier and home markers; ETA and timeline shown.',
               [S('M5_5_Live_tracking_valid', 'Live tracking map', 'The map shows the courier marker on the way, with the ETA in minutes.'),
                S('M5_5_Live_tracking_full', 'Full tracking page', 'Map, ETA, status timeline, items and the chat button on one page.')]),
             T('Valid', 'Order delivered and completed', 'Order #44 Delivered; customer clicks Complete', 'Timeline finished; order completed and points credited.',
               [S('M5_5_Delivered_tracking', 'Delivered state', 'Tracking stops and the customer is asked to confirm they received the order.'),
                S('M5_5_Complete_valid_after', 'Order completed', 'The order is completed and the earned points are added to the balance.')]),
             T('Invalid', 'Not signed in', 'Open Track order without a customer session', 'Tracking not shown; customer must sign in.',
               [S('M1_2_Profile_signed_out', 'Sign in required', 'Guests are sent to the Sign in page, so no one can follow another customer’s order.')]),
         ]),
]

P6 = [
    dict(id='6.1', name='Generate Kitchen Ticket', crud='Create', ad='AD_M6_1_Generate_Kitchen_Ticket',
         fr='The system shall create one kitchen ticket per café automatically when an order is paid.',
         desc=['Kitchen tickets are created by the system, not typed by staff. After the customer completes payment the system reads the paid order and its items '
               'and groups the items by café, because one order may contain dishes from several cafés.',
               'One Order_Tracking_Item ticket with status Pending is inserted for each café, the Order_Tracking row (Pending) and the first status log are '
               'inserted, and the tickets appear in each café’s kitchen queue. The customer sees “Order placed” on the tracking page. If the payment fails, '
               'no ticket is created.'],
         tests=[
             T('Valid', 'Paid order creates a ticket', 'Order #43 paid by card', 'Ticket appears in 95 Degres Art Cafe’s queue as Order Placed.',
               [S('M4_5_Pay_valid_after', 'Order paid', 'The successful payment triggers the ticket.'),
                S('M6_1_Queue_valid', 'Ticket in the kitchen queue', 'The new ticket appears in the café’s kitchen queue with its items, options and PIN.')]),
             T('Invalid', 'Payment declined', 'Card 4000 0000 0000 0002', 'No Payment, so no ticket is created.',
               [S('M4_5_Pay_invalid_after', 'Declined payment', 'Because Stripe declined the card no order exists and the kitchen receives no ticket.')]),
         ]),
    dict(id='6.2', name='View Kitchen Queue', crud='Retrieve', ad='AD_M6_2_View_Kitchen_Queue',
         fr='The system shall show kitchen staff only their own café’s active tickets with items, options, remarks and counters per status.',
         desc=['Kitchen staff sign in and open the Kitchen page. The system checks that the staff member is assigned to a café; if not it shows “You are not '
               'assigned to a café. Contact a manager.”',
               'Otherwise it loads this café’s tickets with items, options and remarks, counts them as Pending, Accepted, Preparing and Ready, and shows them in '
               'order. The page refreshes itself so new orders appear automatically.'],
         tests=[
             T('Valid', 'Kitchen staff open the queue', 'Kitchen staff of 95 Degres Art Cafe', 'Own café tickets and status counters shown.',
               [S('M6_1_Queue_valid', 'Kitchen queue', 'The counters and the active tickets of this café only.')]),
             T('Invalid', 'Not signed in as kitchen staff', 'Open the kitchen page without a staff session', 'Queue not shown; kitchen sign-in page.',
               [S('M6_2_Queue_access_invalid', 'Kitchen sign-in required', 'Without a kitchen session the queue is protected and the sign-in page is shown.')]),
         ]),
    dict(id='6.3', name='Update Preparation Status', crud='Update', ad='AD_M6_3_Update_Preparation_Status',
         fr='The system shall let kitchen staff move their café’s ticket from Pending to Accepted, Preparing and Ready for Pickup, in order.',
         desc=['Kitchen staff click Order Accepted, Preparing or Ready on a ticket. The system checks that the ticket belongs to the staff member’s café (“This '
               'order does not belong to your assigned café.”) and that the new status is the allowed next step (“Cannot change from X to Y for your café.”).',
               'When valid, the ticket status is updated, the overall order status is worked out from all the cafés’ tickets and logged, the ticket moves on and a '
               'toast confirms the change. Only the next allowed button is shown, so steps cannot be skipped from the page.'],
         tests=[
             T('Valid', 'Accept the ticket', 'Order #44: Order Placed → Order Accepted', 'Status Accepted; counter updated.',
               [S('M6_2_Accept_valid_after', 'Ticket accepted', 'The ticket is now Accepted and the Preparing button appears.')]),
             T('Valid', 'Start preparing', 'Order #44: Accepted → Preparing', 'Status Preparing.',
               [S('M6_2_Preparing_valid_after', 'Ticket preparing', 'The ticket is in Preparing and the Ready button appears.')]),
             T('Valid', 'Mark ready', 'Order #44: Preparing → Ready for Pickup', 'Status Ready; the order appears for courier assignment.',
               [S('M6_2_Ready_valid_after', 'Ticket ready', 'The ticket is Ready to Collect and leaves the kitchen’s work buttons.')]),
             T('Invalid', 'Skip or act without access', 'Try to update without a kitchen session (only the next step is offered on the page)',
               'Refused; sign-in page shown. The server rejects skipped steps with “Cannot change from X to Y for your café.”',
               [S('M6_2_Queue_access_invalid', 'Update refused', 'A user who is not signed in as this café’s kitchen staff cannot change the ticket.')]),
         ]),
    dict(id='6.4', name='Cancel Ticket with Reason', crud='Delete', ad='AD_M6_4_Cancel_Ticket_with_Reason',
         fr='The system shall let kitchen staff cancel a Pending, Accepted or Preparing ticket with a reason, refunding the customer in full.',
         desc=['Kitchen staff click Cancel ticket and type the reason. The reason must be 5–200 characters (“Give a reason of at least 5 characters.”), the ticket '
               'must belong to their café and still be Pending, Accepted or Preparing.',
               'The system then refunds the payment through Stripe. If the refund fails everything is rolled back and “The refund could not be processed …” is '
               'shown. If it succeeds the Payment is set to REFUNDED, the order to Cancelled, the reason is logged, the voucher is returned to the customer, '
               'the customer receives a message and the staff see “Ticket #N cancelled and RMx refunded to the customer.”'],
         tests=[
             T('Invalid', 'Reason too short', 'Order #44; Reason: no', 'Not cancelled. “Give a reason of at least 5 characters.”; ticket stays Order Placed.',
               [S('M6_3_Cancel_invalid_input', 'Two-letter reason', 'The Cancel ticket dialog with the reason “no”.'),
                S('M6_3_Cancel_invalid_after', 'Ticket kept', 'The cancel is refused, so order #44 is still Order Placed with its buttons.')]),
             T('Valid', 'Cancel with a reason', 'Order #43; Reason: Out of fresh milk today',
               'Cancelled and refunded. “Ticket #43 cancelled and RM9.01 refunded to the customer.”',
               [S('M6_3_Cancel_valid_input', 'Valid reason', 'A clear reason is typed for cancelling the ticket.'),
                S('M6_3_Cancel_valid_after', 'Ticket cancelled and refunded', 'The ticket leaves the queue and the toast confirms the refund amount.')]),
         ]),
]
