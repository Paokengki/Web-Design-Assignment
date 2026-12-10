// UML activity diagrams, one per process (and per unique feature), with two swimlanes: the user and CafeDash.
// Node spec: [id, lane (0 = user, 1 = system), kind, text]   kind: s start, e end, a action, d decision
// Edge spec: 'from>to' or 'from>to|guard'
const css = `.cluster rect{fill:#fafafa !important;stroke:#555 !important;stroke-width:1.5px !important}
.cluster-label, .cluster-label span{font-weight:bold;font-size:19px !important}
.node.dec foreignObject div{max-width:150px !important;white-space:normal !important;font-size:14px !important;line-height:1.2 !important}
.node.fin circle:first-of-type, .node.fin .outer-circle{fill:#fff !important;stroke:#111 !important;stroke-width:2px !important}`;

// UML final node: outer ring white, inner dot black
const FIN = `svg.querySelectorAll('g.node.fin').forEach((g) => {
	const cs = [...g.querySelectorAll('circle')].sort((a, b) => b.r.baseVal.value - a.r.baseVal.value);
	if (cs.length > 1) { cs[0].style.fill = '#fff'; cs[0].style.stroke = '#111'; cs[0].style.strokeWidth = '2px'; }
	else if (cs[0]) { const c = cs[0].cloneNode(); c.setAttribute('r', cs[0].r.baseVal.value * 0.55); cs[0].style.fill = '#fff'; cs[0].after(c); }
});`;

function act(name, actor, nodes, edges, opts = {}) {
	// Declare every node first, in flow order (start node first), so cycle-breaking treats retry loops as the back edges.
	const decl = [], lane = [[], []];
	for (const [id, l, k, t] of nodes) {
		let n;
		if (k === 's') n = `${id}((" ")):::start`;
		else if (k === 'e') n = `${id}(((" "))):::fin`;
		else if (k === 'd') n = `${id}{"${t}"}:::dec`;
		else n = `${id}("${t}"):::act`;
		decl.push('  ' + n);
		lane[l].push('    ' + id);
	}
	const e = edges.map((s) => {
		const [p, g] = s.split('|');
		const [a, b] = p.split('>');
		return g ? `  ${a} -->|"[${g}]"| ${b}` : `  ${a} --> ${b}`;
	});
	const code = `flowchart TB
  classDef start fill:#111,stroke:#111,color:#111
  classDef fin fill:#111,stroke:#111,stroke-width:3px,color:#111
  classDef act fill:#fff8e6,stroke:#222,stroke-width:1.5px
  classDef dec fill:#ffffff,stroke:#222,stroke-width:1.5px
${decl.join('\n')}
  subgraph L1["CafeDash System"]
    direction TB
${lane[1].join('\n')}
  end
  subgraph L0["${actor}"]
    direction TB
${lane[0].join('\n')}
  end
${e.join('\n')}`;
	return { name: 'AD_' + name, width: opts.width || 1300, css, fontSize: 17, rankSpacing: 38, nodeSpacing: 40, wrap: 230, code, post: FIN };
}

export default [
	// ============================================================ M1 Customer Profile & Loyalty (Chong Meng Wei)
	act('M1_1_Register_Customer_Account', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open the Sign Up page'], ['a2', 0, 'a', 'Enter username, email, phone, password and confirm password'],
		['a3', 0, 'a', 'Click Create account'], ['b1', 1, 'a', 'Validate the form fields'], ['d1', 1, 'd', 'All fields valid?'],
		['b2', 1, 'a', 'Show the error under each invalid field'], ['b3', 1, 'a', 'Look up the username and email in User'],
		['d2', 1, 'd', 'Username or email already used?'], ['b4', 1, 'a', 'Show “That username is taken” / “That email already has an account”'],
		['b5', 1, 'a', 'Hash the password and insert the new User'], ['b6', 1, 'a', 'Sign the customer in and open the dashboard'],
		['a4', 0, 'a', 'See the welcome dashboard'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3', 'a3>b1', 'b1>d1', 'd1>b2|no', 'b2>a2', 'd1>b3|yes', 'b3>d2', 'd2>b4|yes', 'b4>a2', 'd2>b5|no', 'b5>b6', 'b6>a4', 'a4>e']),

	act('M1_2_View_Profile_and_Points', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open My Profile'], ['b0', 1, 'd', 'Signed in?'], ['b1', 1, 'a', 'Redirect to the Login page'],
		['b2', 1, 'a', 'Load the account details from User'], ['b3', 1, 'a', 'Load the saved delivery addresses from User_Address'],
		['b4', 1, 'a', 'Add up points from completed orders and subtract points spent'], ['b5', 1, 'a', 'Work out the loyalty tier and progress to the next tier'],
		['b6', 1, 'a', 'Show the profile, addresses, points balance and tier'], ['a2', 0, 'a', 'Read the profile and points summary'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b0', 'b0>b1|no', 'b1>e', 'b0>b2|yes', 'b2>b3', 'b3>b4', 'b4>b5', 'b5>b6', 'b6>a2', 'a2>e']),

	act('M1_3_Update_Profile_and_Addresses', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open My Profile'], ['a2', 0, 'd', 'What to change?'],
		['a3', 0, 'a', 'Edit username, email or phone and click Save'], ['a4', 0, 'a', 'Add or edit an address and click Save address'],
		['b1', 1, 'a', 'Validate the contact fields'], ['d1', 1, 'd', 'Valid and not used by another account?'],
		['b2', 1, 'a', 'Update the User record'], ['b3', 1, 'd', 'New address and already at the address limit?'],
		['b4', 1, 'a', 'Show “You can save up to N addresses”'], ['b5', 1, 'a', 'Validate label, recipient, phone, street, city, 5-digit postcode and state'],
		['d2', 1, 'd', 'All address fields valid?'], ['b6', 1, 'a', 'Insert or update the User_Address row'],
		['b7', 1, 'a', 'Highlight the invalid fields with their messages'], ['b8', 1, 'a', 'Show a success message and refresh the profile'],
		['m', 0, 'a', 'See the updated profile'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3|contact details', 'a2>a4|address', 'a3>b1', 'b1>d1', 'd1>b7|no', 'd1>b2|yes', 'b2>b8',
		'a4>b3', 'b3>b4|yes', 'b4>m', 'b3>b5|no', 'b5>d2', 'd2>b7|no', 'd2>b6|yes', 'b6>b8', 'b7>a2', 'b8>m', 'm>e']),

	act('M1_4_Deactivate_Account', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Deactivate account on My Profile'], ['a2', 0, 'a', 'Type the current password in the confirm box'],
		['d0', 0, 'd', 'Confirm?'], ['b1', 1, 'a', 'Check the password against the stored hash'], ['d1', 1, 'd', 'Password correct?'],
		['b2', 1, 'a', 'Show “Password is wrong. Account not deactivated.”'], ['b3', 1, 'a', 'Set User.Deleted_at to now'],
		['b4', 1, 'a', 'Sign the customer out and return to the home page'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>d0', 'd0>e|cancel', 'd0>b1|confirm', 'b1>d1', 'd1>b2|no', 'b2>a2', 'd1>b3|yes', 'b3>b4', 'b4>e']),

	act('M1_5_Unique_Redeem_Points_for_Voucher', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open the Rewards tab'], ['b0', 1, 'a', 'Show points balance and the reward catalogue'],
		['a2', 0, 'a', 'Pick a reward and confirm Redeem'], ['b1', 1, 'a', 'Start a transaction and lock the reward row'],
		['d1', 1, 'd', 'Account active, reward exists and is not paused?'], ['d2', 1, 'd', 'Released, not expired and stock left?'],
		['d3', 1, 'd', 'Under the per-member limit?'], ['d4', 1, 'd', 'Enough points?'],
		['b2', 1, 'a', 'Roll back and show the reason, e.g. “You need 120 more points for this reward.”'],
		['b3', 1, 'a', 'Insert User_Voucher with the points spent and commit'], ['b4', 1, 'a', 'Show the new voucher and the lower balance'],
		['a3', 0, 'a', 'Use the voucher at checkout later'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b0', 'b0>a2', 'a2>b1', 'b1>d1', 'd1>b2|no', 'd1>d2|yes', 'd2>b2|no', 'd2>d3|yes', 'd3>b2|no', 'd3>d4|yes', 'd4>b2|no', 'd4>b3|yes', 'b2>b0', 'b3>b4', 'b4>a3', 'a3>e']),

	// ============================================================ M2 Promotional Vouchers & Discounts (Chong Meng Wei)
	act('M2_1_Create_Promotion', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Promotions and click New promotion'],
		['a2', 0, 'a', 'Enter code, title, discount %, limit, minimum spend, points cost, per-member limit, release and expiry'],
		['a3', 0, 'a', 'Click Save'], ['b1', 1, 'a', 'Validate each field (code 4–20 A–Z/0–9/dash, discount 1–100, expiry after release …)'],
		['d1', 1, 'd', 'All valid?'], ['b2', 1, 'a', 'Check the code is unique'], ['d2', 1, 'd', 'Code free?'],
		['b3', 1, 'a', 'Highlight the invalid fields, e.g. “This code already exists.”'], ['b4', 1, 'a', 'Insert the Promotion row'],
		['b5', 1, 'a', 'Add the card to the promotion board and show “Promotion created.”'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3', 'a3>b1', 'b1>d1', 'd1>b3|no', 'd1>b2|yes', 'b2>d2', 'd2>b3|no', 'd2>b4|yes', 'b3>a2', 'b4>b5', 'b5>e']),

	act('M2_2_View_Promotion_Board', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Promotions'], ['b1', 1, 'a', 'Read all promotions and their redemption counts'],
		['b2', 1, 'a', 'Label each one Scheduled, Live, Paused, Sold out or Expired'], ['b3', 1, 'a', 'Show stats and the promotion cards'],
		['a2', 0, 'd', 'Filter or search?'], ['a3', 0, 'a', 'Pick a status tab or type a code / title'],
		['b4', 1, 'a', 'Show only the matching promotions'], ['d1', 1, 'd', 'Any match?'], ['b5', 1, 'a', 'Show “No promotions match”'],
		['a4', 0, 'a', 'Review the promotions'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>b2', 'b2>b3', 'b3>a2', 'a2>a4|no', 'a2>a3|yes', 'a3>b4', 'b4>d1', 'd1>b5|no', 'b5>a3', 'd1>a4|yes', 'a4>e']),

	act('M2_3_Update_or_Pause_Promotion', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open the menu on a promotion card'], ['a2', 0, 'd', 'Action?'],
		['a3', 0, 'a', 'Click Pause / Resume'], ['b1', 1, 'a', 'Flip Is_active and refresh the card'],
		['a4', 0, 'a', 'Click Edit, change the details and Save'], ['b2', 1, 'a', 'Validate the fields'], ['d1', 1, 'd', 'Valid?'],
		['d2', 1, 'd', 'New limit below redemptions so far, or points cost removed after point redemptions?'],
		['b3', 1, 'a', 'Highlight the problem, e.g. “Limit is below current redemptions.”'], ['b4', 1, 'a', 'Update the Promotion row'],
		['b5', 1, 'a', 'Show “Promotion updated.”'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3|pause / resume', 'a3>b1', 'b1>b5', 'a2>a4|edit', 'a4>b2', 'b2>d1', 'd1>b3|no', 'd1>d2|yes', 'd2>b3|yes', 'd2>b4|no', 'b3>a4', 'b4>b5', 'b5>e']),

	act('M2_4_Delete_Promotion', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Choose Delete on a promotion card'], ['a2', 0, 'd', 'Confirm the delete?'],
		['b1', 1, 'a', 'Count member vouchers bought with points'], ['d1', 1, 'd', 'Any redeemed with points?'],
		['b2', 1, 'a', 'Refuse: “… can’t be deleted. Deactivate it instead.”'], ['b3', 1, 'a', 'Delete the Promotion row'],
		['b4', 1, 'a', 'Remove the card and show “Promotion deleted.”'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>e|cancel', 'a2>b1|delete', 'b1>d1', 'd1>b2|yes', 'b2>e', 'd1>b3|no', 'b3>b4', 'b4>e']),

	// ============================================================ M3 Admin Users & Staff (Chong Meng Wei)
	act('M3_1_Create_Staff_Account', 'Super Admin', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Staff & roles and click Add staff'],
		['a2', 0, 'a', 'Enter name, work email, phone, role, café (kitchen) or plate (courier), optional password'],
		['a3', 0, 'a', 'Click Create'], ['b1', 1, 'a', 'Validate fields, role and café; check the email is unique'],
		['d1', 1, 'd', 'Valid?'], ['b2', 1, 'a', 'Highlight the errors, e.g. “Another staff member uses this email.”'],
		['d2', 1, 'd', 'Password typed?'], ['d3', 1, 'd', 'At least 8 chars with a letter and a number?'],
		['b3', 1, 'a', 'Generate a random temporary password'], ['b4', 1, 'a', 'Hash the password and insert the Staff row'],
		['b5', 1, 'a', 'Show the new row (and the temporary password once)'], ['a4', 0, 'a', 'Pass the login details to the new staff member'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3', 'a3>b1', 'b1>d1', 'd1>b2|no', 'b2>a2', 'd1>d2|yes', 'd2>b3|no', 'd2>d3|yes', 'd3>b2|no', 'd3>b4|yes', 'b3>b4', 'b4>b5', 'b5>a4', 'a4>e']),

	act('M3_2_Search_and_View_Users', 'Super Admin / Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Staff & roles or Members'], ['b1', 1, 'a', 'Check the signed-in role can open the page'],
		['d0', 1, 'd', 'Allowed?'], ['b0', 1, 'a', 'Show the access-denied page'], ['b2', 1, 'a', 'List accounts with role / tier and status'],
		['a2', 0, 'a', 'Type a name or email, pick a role or status filter'], ['b3', 1, 'a', 'Return the matching accounts with page numbers'],
		['d1', 1, 'd', 'Any match?'], ['b4', 1, 'a', 'Show “No accounts match your search.”'], ['a3', 0, 'a', 'Review the account list'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>d0', 'd0>b0|no', 'b0>e', 'd0>b2|yes', 'b2>a2', 'a2>b3', 'b3>d1', 'd1>b4|no', 'b4>a2', 'd1>a3|yes', 'a3>e']),

	act('M3_3_Update_Staff_Role_and_Details', 'Super Admin', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open the menu on a staff row'], ['a2', 0, 'd', 'Action?'],
		['b0', 1, 'd', 'Own account or another Super Admin?'], ['b00', 1, 'a', 'Refuse: “Super Admin accounts are protected.”'],
		['a3', 0, 'a', 'Edit details and Save'], ['a4', 0, 'a', 'Pick a new role'], ['a5', 0, 'a', 'Click Reset password'],
		['b1', 1, 'a', 'Validate the fields and email'], ['d1', 1, 'd', 'Valid?'], ['b2', 1, 'a', 'Highlight the errors'],
		['b3', 1, 'a', 'Update the Staff row (role change clears café / plate that no longer applies)'],
		['b4', 1, 'a', 'Generate a temporary password and store its hash'], ['b5', 1, 'a', 'Refresh the row and show a success message'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3|edit', 'a2>a4|change role', 'a2>a5|reset password', 'a3>b0', 'a4>b0', 'a5>b0', 'b0>b00|yes', 'b00>e',
		'b0>b1|no, edit', 'b0>b3|no, role', 'b0>b4|no, reset', 'b1>d1', 'd1>b2|no', 'b2>a3', 'd1>b3|yes', 'b3>b5', 'b4>b5', 'b5>e']),

	act('M3_4_Suspend_or_Deactivate_Account', 'Super Admin / Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Pick Suspend, Deactivate or Reactivate on a staff or member row'],
		['a2', 0, 'd', 'Confirm?'], ['b1', 1, 'd', 'Target is protected (own / Super Admin)?'],
		['b2', 1, 'a', 'Refuse with “Super Admin accounts are protected.”'], ['d1', 1, 'd', 'Valid status?'],
		['b3', 1, 'a', 'Show “Invalid status.”'], ['b4', 1, 'a', 'Update Staff.Status, or User.Suspend / Deleted_at'],
		['b5', 1, 'a', 'Refresh the status badge; the account can no longer sign in'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>e|cancel', 'a2>b1|confirm', 'b1>b2|yes', 'b2>e', 'b1>d1|no', 'd1>b3|no', 'b3>e', 'd1>b4|yes', 'b4>b5', 'b5>e']),

	// ============================================================ M4 Shopping Cart & Order Placement (Khoo Zong Zhe)
	act('M4_1_Add_Item_to_Cart', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open a café menu and click a dish'], ['a2', 0, 'a', 'Choose quantity, sugar / ice level (drinks) and a remark'],
		['a3', 0, 'a', 'Click Add to cart'], ['b1', 1, 'a', 'Look up the dish in Food'], ['d1', 1, 'd', 'Still on the menu?'],
		['d2', 1, 'd', 'In stock?'], ['b2', 1, 'a', 'Show “That item is no longer on the menu.” / “Sorry, X is sold out right now.”'],
		['d3', 1, 'd', 'Same dish with same options already in cart?'], ['b3', 1, 'a', 'Increase that line’s quantity (max limit)'],
		['b4', 1, 'a', 'Add a new cart line to the session'], ['b5', 1, 'a', 'Update the cart badge and show “Added to cart”'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3', 'a3>b1', 'b1>d1', 'd1>b2|no', 'd1>d2|yes', 'd2>b2|no', 'b2>e', 'd2>d3|yes', 'd3>b3|yes', 'd3>b4|no', 'b3>b5', 'b4>b5', 'b5>e']),

	act('M4_2_View_Cart_Summary', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open the cart'], ['b1', 1, 'a', 'Re-price every line from Food and drop dishes removed or sold out'],
		['d1', 1, 'd', 'Cart empty?'], ['b2', 1, 'a', 'Show the empty-cart message'], ['a2', 0, 'd', 'Apply a voucher?'],
		['a3', 0, 'a', 'Type a code or pick a voucher card'], ['b3', 1, 'a', 'Check the code (exists, active, dates, minimum spend, stock, already used)'],
		['d2', 1, 'd', 'Valid?'], ['b4', 1, 'a', 'Show the reason, e.g. “Spend at least RM20.00 to use this voucher.”'],
		['b5', 1, 'a', 'Save the code in the session'], ['b6', 1, 'a', 'Show lines, subtotal, discount, SST and total'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>d1', 'd1>b2|yes', 'b2>e', 'd1>b6|no', 'b6>a2', 'a2>e|no', 'a2>a3|yes', 'a3>b3', 'b3>d2', 'd2>b4|no', 'b4>a2', 'd2>b5|yes', 'b5>b6']),

	act('M4_3_Update_Item_Quantity', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Press + / − on a cart line'], ['b1', 1, 'a', 'Find the line by its cart ID'],
		['d1', 1, 'd', 'Line still in cart?'], ['b2', 1, 'a', 'Show “That item is no longer in your cart.”'], ['d2', 1, 'd', 'New quantity is 0?'],
		['b3', 1, 'a', 'Remove the line'], ['b4', 1, 'a', 'Set the quantity (capped at the maximum)'], ['b5', 1, 'a', 'Recalculate and show the new totals'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>d1', 'd1>b2|no', 'b2>e', 'd1>d2|yes', 'd2>b3|yes', 'd2>b4|no', 'b3>b5', 'b4>b5', 'b5>e']),

	act('M4_4_Remove_Item_or_Clear_Cart', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'd', 'Remove one line or clear all?'], ['a2', 0, 'a', 'Click Remove on a line'], ['a3', 0, 'a', 'Click Clear cart'],
		['a4', 0, 'd', 'Confirm clear?'], ['b1', 1, 'a', 'Delete the line from the session cart'], ['b2', 1, 'a', 'Empty the cart and forget the voucher'],
		['b3', 1, 'a', 'Recalculate and refresh the cart'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2|one', 'a1>a3|all', 'a2>b1', 'a3>a4', 'a4>e|cancel', 'a4>b2|yes', 'b1>b3', 'b2>b3', 'b3>e']),

	act('M4_5_Check_Out_and_Place_Order', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Checkout, choose Delivery or Pickup and an address'], ['b1', 1, 'd', 'Signed in and cart not empty?'],
		['b2', 1, 'a', 'Ask the customer to sign in / show the empty cart'], ['b3', 1, 'a', 'Re-check prices and the voucher; create a Stripe Checkout session'],
		['a2', 0, 'a', 'Pay on the Stripe page'], ['d1', 1, 'd', 'Payment succeeded?'], ['b4', 1, 'a', 'Return to the cart with “Payment was cancelled.”'],
		['b5', 1, 'a', 'Insert Payment and Payment_Item (receipt snapshot)'], ['b6', 1, 'a', 'Record the voucher use and create Order_Tracking (Pending)'],
		['b7', 1, 'a', 'Empty the cart and show the order success page'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>b2|no', 'b2>e', 'b1>b3|yes', 'b3>a2', 'a2>d1', 'd1>b4|no', 'b4>e', 'd1>b5|yes', 'b5>b6', 'b6>b7', 'b7>e']),

	// ============================================================ M5 Delivery & Driver Dispatch (Khoo Zong Zhe)
	act('M5_1_Assign_Courier_to_Order', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Deliveries and click Assign Courier on a ready order'], ['b1', 1, 'a', 'List active couriers'],
		['a2', 0, 'a', 'Pick a courier and confirm'], ['d1', 1, 'd', 'Every café marked Ready for Pickup?'], ['d2', 1, 'd', 'Courier selected and available?'],
		['b2', 1, 'a', 'Show the reason, e.g. “Selected courier is not available.”'], ['b3', 1, 'a', 'Set Courier_ID, Assigned_By and status Assigned'],
		['b4', 1, 'a', 'Write Order_Status_Log and notify the customer'], ['b5', 1, 'a', 'Show “Courier assigned to Order #N.”'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>a2', 'a2>d1', 'd1>b2|no', 'd1>d2|yes', 'd2>b2|no', 'b2>e', 'd2>b3|yes', 'b3>b4', 'b4>b5', 'b5>e']),

	act('M5_2_View_Delivery_Details', 'Courier / Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open My Deliveries (courier) or Deliveries (manager)'], ['b1', 1, 'd', 'Role?'],
		['b2', 1, 'a', 'Load orders assigned to this courier'], ['b3', 1, 'a', 'Load ready orders and active deliveries'],
		['d1', 1, 'd', 'Any orders?'], ['b4', 1, 'a', 'Show the empty state'], ['b5', 1, 'a', 'Show cards with customer, address, items, status and PIN'],
		['a2', 0, 'a', 'Read the delivery details'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>b2|courier', 'b1>b3|manager', 'b2>d1', 'b3>d1', 'd1>b4|no', 'b4>e', 'd1>b5|yes', 'b5>a2', 'a2>e']),

	act('M5_3_Update_Delivery_Progress', 'Courier', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Out for Delivery or Delivered on an assigned order'], ['d1', 1, 'd', 'Assigned to this courier?'],
		['b1', 1, 'a', 'Show “You are not assigned to this delivery.”'], ['d2', 1, 'd', 'Allowed next status?'],
		['b2', 1, 'a', 'Show “Cannot change from X to Y.”'], ['b3', 1, 'a', 'Update Order_Tracking status and time'],
		['b4', 1, 'a', 'Write Order_Status_Log; on Delivered set Payment.Completed_at (points earned)'], ['b5', 1, 'a', 'Refresh the card and show a success message'], ['e', 0, 'e'],
	], ['s>a1', 'a1>d1', 'd1>b1|no', 'b1>e', 'd1>d2|yes', 'd2>b2|no', 'b2>e', 'd2>b3|yes', 'b3>b4', 'b4>b5', 'b5>e']),

	act('M5_4_Remove_or_Reassign_Courier', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Remove Courier or Reassign Courier on an Assigned order'], ['a2', 0, 'a', 'Type the reason and confirm'],
		['d1', 1, 'd', 'Reason 5–200 characters?'], ['b1', 1, 'a', 'Show the reason error'], ['d2', 1, 'd', 'Still Assigned (not out for delivery)?'],
		['b2', 1, 'a', 'Show “Only an order that is Assigned … can have its courier removed.”'],
		['b3', 1, 'a', 'Clear the courier, set Ready for Pickup and log the reason'], ['b4', 1, 'a', 'Show “Courier X removed. Order #N is back in Ready for Pickup.”'],
		['d3', 0, 'd', 'Reassign?'], ['a3', 0, 'a', 'Pick the new courier (Assign Courier flow)'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>d1', 'd1>b1|no', 'b1>a2', 'd1>d2|yes', 'd2>b2|no', 'b2>e', 'd2>b3|yes', 'b3>b4', 'b4>d3', 'd3>e|no', 'd3>a3|yes', 'a3>e']),

	act('M5_5_Unique_Live_Delivery_Tracking', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Track order'], ['b1', 1, 'd', 'Order belongs to this customer?'], ['b2', 1, 'a', 'Show “Order not found.”'],
		['b3', 1, 'a', 'Load status, café and destination positions'], ['d1', 1, 'd', 'Out for delivery?'],
		['b4', 1, 'a', 'Read the latest courier location from Delivery_Location'], ['b5', 1, 'a', 'Work out the remaining minutes (ETA)'],
		['b6', 1, 'a', 'Draw the map with café, courier and home markers, timeline and ETA'], ['a2', 0, 'a', 'Watch the map update every few seconds'],
		['d2', 1, 'd', 'Delivered or cancelled?'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>b2|no', 'b2>e', 'b1>b3|yes', 'b3>d1', 'd1>b4|yes', 'b4>b5', 'd1>b6|no', 'b5>b6', 'b6>a2', 'a2>d2', 'd2>b3|no, poll again', 'd2>e|yes']),

	// ============================================================ M6 Kitchen Order Processing (Khoo Zong Zhe)
	act('M6_1_Generate_Kitchen_Ticket', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Complete payment at checkout'], ['b1', 1, 'a', 'Read the paid order and its items'],
		['b2', 1, 'a', 'Group the items by café'], ['b3', 1, 'a', 'Insert one Order_Tracking_Item ticket per café (Pending)'],
		['b4', 1, 'a', 'Insert the Order_Tracking row (Pending) and the first status log'], ['b5', 1, 'a', 'Tickets appear in each café’s kitchen queue'],
		['a2', 0, 'a', 'See “Order placed” on the tracking page'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>b2', 'b2>b3', 'b3>b4', 'b4>b5', 'b5>a2', 'a2>e']),

	act('M6_2_View_Kitchen_Queue', 'Kitchen Staff', [
		['s', 0, 's'], ['a1', 0, 'a', 'Sign in and open the Kitchen page'], ['d1', 1, 'd', 'Assigned to a café?'],
		['b1', 1, 'a', 'Show “You are not assigned to a café. Contact a manager.”'], ['b2', 1, 'a', 'Load this café’s tickets with items, options and remarks'],
		['b3', 1, 'a', 'Sort into New, Preparing and Ready columns'], ['a2', 0, 'a', 'Read the tickets; the page refreshes itself'], ['e', 0, 'e'],
	], ['s>a1', 'a1>d1', 'd1>b1|no', 'b1>e', 'd1>b2|yes', 'b2>b3', 'b3>a2', 'a2>e']),

	act('M6_3_Update_Preparation_Status', 'Kitchen Staff', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Accept, Start preparing or Mark ready on a ticket'], ['d1', 1, 'd', 'Ticket from this café?'],
		['b1', 1, 'a', 'Show “This order does not belong to your assigned café.”'], ['d2', 1, 'd', 'Allowed next step?'],
		['b2', 1, 'a', 'Show “Cannot change from X to Y for your café.”'], ['b3', 1, 'a', 'Update the ticket status'],
		['b4', 1, 'a', 'Work out the overall order status from all tickets and log it'], ['b5', 1, 'a', 'Move the ticket to the next column and show a toast'], ['e', 0, 'e'],
	], ['s>a1', 'a1>d1', 'd1>b1|no', 'b1>e', 'd1>d2|yes', 'd2>b2|no', 'b2>e', 'd2>b3|yes', 'b3>b4', 'b4>b5', 'b5>e']),

	act('M6_4_Cancel_Ticket_with_Reason', 'Kitchen Staff', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Cancel ticket and type the reason'], ['d1', 1, 'd', 'Reason 5–200 characters?'],
		['b1', 1, 'a', 'Show “Give a reason of at least 5 characters.”'], ['d2', 1, 'd', 'Own café and still Pending / Accepted / Preparing?'],
		['b2', 1, 'a', 'Show “Only tickets that are Pending, Accepted or Preparing can be cancelled by the kitchen.”'],
		['b3', 1, 'a', 'Refund the payment through Stripe'], ['d3', 1, 'd', 'Refund OK?'], ['b4', 1, 'a', 'Roll back and show “The refund could not be processed …”'],
		['b5', 1, 'a', 'Set Payment REFUNDED and order Cancelled; log the reason; return the voucher'],
		['b6', 1, 'a', 'Message the customer and show “Ticket #N cancelled and RMx refunded.”'], ['e', 0, 'e'],
	], ['s>a1', 'a1>d1', 'd1>b1|no', 'b1>e', 'd1>d2|yes', 'd2>b2|no', 'b2>e', 'd2>b3|yes', 'b3>d3', 'd3>b4|no', 'b4>e', 'd3>b5|yes', 'b5>b6', 'b6>e']),

	// ============================================================ M7 Food Menu & Category (Ong Keng Jin)
	act('M7_1_Add_Food_Item', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Restaurants, pick a café, click Add dish'],
		['a2', 0, 'a', 'Enter name, category, price, description, availability and a photo'], ['a3', 0, 'a', 'Click Save'],
		['b1', 1, 'a', 'Validate (name, category from list, price RM0.10–9999, photo required)'], ['d1', 1, 'd', 'Valid?'],
		['d2', 1, 'd', 'Dish name unique in this café?'], ['b2', 1, 'a', 'Highlight the errors, e.g. “This café already has a dish with this name.”'],
		['b3', 1, 'a', 'Insert the Food row and save the photo'], ['b4', 1, 'a', 'Refresh the menu table'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3', 'a3>b1', 'b1>d1', 'd1>b2|no', 'd1>d2|yes', 'd2>b2|no', 'b2>a2', 'd2>b3|yes', 'b3>b4', 'b4>e']),

	act('M7_2_Browse_and_Search_Menu', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open Home / a café, or type in the search box'], ['b1', 1, 'a', 'Find cafés and dishes matching the keyword and category'],
		['d1', 1, 'd', 'Any results?'], ['b2', 1, 'a', 'Show “No dishes match”'], ['b3', 1, 'a', 'Show dishes grouped by category with price and photo'],
		['b4', 1, 'a', 'Mark sold-out dishes and disable their Add button'], ['a2', 0, 'a', 'Browse the menu'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>d1', 'd1>b2|no', 'b2>a1', 'd1>b3|yes', 'b3>b4', 'b4>a2', 'a2>e']),

	act('M7_3_Edit_Food_Item_and_Availability', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Edit on a dish'], ['a2', 0, 'a', 'Change details or set Availability to In stock / Sold out'],
		['a3', 0, 'a', 'Click Save'], ['b1', 1, 'a', 'Validate the fields and the availability value'], ['d1', 1, 'd', 'Valid and name unique?'],
		['b2', 1, 'a', 'Highlight the errors, e.g. “Pick In stock or Sold out.”'], ['b3', 1, 'a', 'Update the Food row (rename photo if the name changed)'],
		['b4', 1, 'a', 'Refresh the table with the new availability pill'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3', 'a3>b1', 'b1>d1', 'd1>b2|no', 'b2>a2', 'd1>b3|yes', 'b3>b4', 'b4>e']),

	act('M7_4_Delete_Food_Item', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Delete on a dish'], ['a2', 0, 'd', 'Confirm?'], ['b1', 1, 'a', 'Delete the Food row'],
		['b2', 1, 'a', 'Past receipts keep the dish name and price (Food_ID set to null)'], ['b3', 1, 'a', 'Refresh the menu table'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>e|cancel', 'a2>b1|delete', 'b1>b2', 'b2>b3', 'b3>e']),

	// ============================================================ M8 Feedback & Ratings (Ong Keng Jin)
	act('M8_1_Submit_Rating_and_Review', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open a delivered order and click Rate this order'], ['a2', 0, 'a', 'Pick 1–5 stars and write a comment'],
		['a3', 0, 'a', 'Click Submit'], ['d0', 1, 'd', 'Own delivered order, not yet reviewed?'], ['b0', 1, 'a', 'Show “You have already reviewed this order.”'],
		['d1', 1, 'd', 'Rating 1–5 and comment 10–1000 characters?'], ['b1', 1, 'a', 'Highlight the errors'],
		['b2', 1, 'a', 'Insert the Review (Pending)'], ['b3', 1, 'a', 'Recalculate the café rating'], ['b4', 1, 'a', 'Show the review on the order'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>a3', 'a3>d0', 'd0>b0|no', 'b0>e', 'd0>d1|yes', 'd1>b1|no', 'b1>a2', 'd1>b2|yes', 'b2>b3', 'b3>b4', 'b4>e']),

	act('M8_2_View_Reviews', 'Customer / Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open My reviews (customer) or Reviews (manager)'], ['b1', 1, 'd', 'Role?'],
		['b2', 1, 'a', 'Load this customer’s reviews with replies'], ['b3', 1, 'a', 'Load all reviews with stats (average, issues, hidden)'],
		['a2', 0, 'a', 'Filter by rating, status, café or keyword'], ['b4', 1, 'a', 'Show matching reviews'], ['d1', 1, 'd', 'Any match?'],
		['b5', 1, 'a', 'Show the empty state'], ['a3', 0, 'a', 'Read the reviews'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>b2|customer', 'b1>b3|manager', 'b2>a3', 'b3>a2', 'a2>b4', 'b4>d1', 'd1>b5|no', 'b5>a2', 'd1>a3|yes', 'a3>e']),

	act('M8_3_Edit_Review_or_Reply_and_Set_Status', 'Customer / Manager', [
		['s', 0, 's'], ['a0', 0, 'd', 'Who?'], ['a1', 0, 'a', 'Customer edits stars / comment and saves'],
		['a2', 0, 'a', 'Manager writes a reply, picks Pending / Investigating / Resolved and saves'],
		['d1', 1, 'd', 'Within the edit window and not hidden?'], ['b1', 1, 'a', 'Show “The 24-hour edit window has passed.”'],
		['d2', 1, 'd', 'Rating and comment valid?'], ['b2', 1, 'a', 'Update the review and recalculate the café rating'],
		['d3', 1, 'd', 'Reply 1–1000 characters and valid status?'], ['b3', 1, 'a', 'Highlight the errors, e.g. “Write a reply for the customer.”'],
		['b4', 1, 'a', 'Save the reply, who replied and when, and the status'], ['b5', 1, 'a', 'Refresh the review card'], ['e', 0, 'e'],
	], ['s>a0', 'a0>a1|customer', 'a0>a2|manager', 'a1>d1', 'd1>b1|no', 'b1>e', 'd1>d2|yes', 'd2>b3|no', 'd2>b2|yes', 'b2>b5',
		'a2>d3', 'd3>b3|no', 'd3>b4|yes', 'b3>a0', 'b4>b5', 'b5>e']),

	act('M8_4_Hide_or_Restore_Review', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Click Hide or Restore on a review'], ['a2', 0, 'd', 'Confirm?'], ['d1', 1, 'd', 'Hide?'],
		['b1', 1, 'a', 'Set Is_hidden = 1 with who and when'], ['b2', 1, 'a', 'Set Is_hidden = 0 and clear who / when'],
		['b3', 1, 'a', 'Recalculate the café rating without hidden reviews'], ['b4', 1, 'a', 'Refresh the review and stats'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>e|cancel', 'a2>d1|yes', 'd1>b1|hide', 'd1>b2|restore', 'b1>b3', 'b2>b3', 'b3>b4', 'b4>e']),

	act('M8_5_Unique_Recalculate_Cafe_Rating', 'Customer / Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'A review is submitted, edited, hidden or restored'], ['d0', 1, 'd', 'Review linked to a café?'],
		['b1', 1, 'a', 'Count visible reviews and average their stars'], ['d1', 1, 'd', 'At least one visible review?'],
		['b2', 1, 'a', 'Keep the current café rating'], ['b3', 1, 'a', 'Save the average (2 decimals) in Restaurant.Rating'],
		['b4', 1, 'a', 'Café cards, menus and the ranking show the new rating'], ['a2', 0, 'a', 'See the updated star rating'], ['e', 0, 'e'],
	], ['s>a1', 'a1>d0', 'd0>e|no', 'd0>b1|yes', 'b1>d1', 'd1>b2|no', 'b2>e', 'd1>b3|yes', 'b3>b4', 'b4>a2', 'a2>e']),

	// ============================================================ M9 Bill & Order History (Ong Keng Jin)
	act('M9_1_Generate_Receipt_Snapshot', 'Customer', [
		['s', 0, 's'], ['a1', 0, 'a', 'Finish paying at checkout'], ['b1', 1, 'd', 'Stripe confirms the payment?'], ['b2', 1, 'a', 'No bill is created; back to the cart'],
		['b3', 1, 'a', 'Insert the Payment header: subtotal, discount, SST, total, provider ID'],
		['b4', 1, 'a', 'Copy each line into Payment_Item: name, type, unit price, quantity, options'],
		['b5', 1, 'a', 'Show the receipt on the success page'], ['a2', 0, 'a', 'View or print the receipt'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>b2|no', 'b2>e', 'b1>b3|yes', 'b3>b4', 'b4>b5', 'b5>a2', 'a2>e']),

	act('M9_2_Search_and_View_Bills', 'Customer / Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Open My orders (customer) or Bills & receipts (manager)'], ['b1', 1, 'a', 'List non-archived bills, newest first'],
		['a2', 0, 'a', 'Enter order ID / name, status and a date range'], ['d1', 1, 'd', 'End date before start date?'],
		['b2', 1, 'a', 'Show “The end date is before the start date.”'], ['b3', 1, 'a', 'Show matching bills and the count'],
		['d2', 1, 'd', 'Any match?'], ['b4', 1, 'a', 'Show “No orders match.”'], ['a3', 0, 'a', 'Open a bill to see the receipt'],
		['b5', 1, 'a', 'Show the receipt with items and totals'], ['e', 0, 'e'],
	], ['s>a1', 'a1>b1', 'b1>a2', 'a2>d1', 'd1>b2|yes', 'b2>a2', 'd1>b3|no', 'b3>d2', 'd2>b4|no', 'b4>a2', 'd2>a3|yes', 'a3>b5', 'b5>e']),

	act('M9_3_Update_Billing_Note_or_Reissue', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'a', 'Choose Edit note / re-issue receipt on a bill'], ['a2', 0, 'a', 'Type a note and/or tick Re-issue receipt, then Save'],
		['d1', 1, 'd', 'Note empty or 3–255 characters?'], ['b1', 1, 'a', 'Highlight the note error'], ['d2', 1, 'd', 'Re-issue ticked on a bill that is not paid?'],
		['b2', 1, 'a', 'Show that only paid bills can be re-issued'], ['d3', 1, 'd', 'Anything changed?'], ['b3', 1, 'a', 'Show “Nothing changed …”'],
		['b4', 1, 'a', 'Save Billing_note and Receipt_reissued_at'], ['b5', 1, 'a', 'Show “Bill updated (and receipt re-issued).”'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2', 'a2>d1', 'd1>b1|no', 'b1>a2', 'd1>d2|yes', 'd2>b2|yes', 'b2>a2', 'd2>d3|no', 'd3>b3|no', 'b3>a2', 'd3>b4|yes', 'b4>b5', 'b5>e']),

	act('M9_4_Archive_or_Restore_Bill', 'Manager', [
		['s', 0, 's'], ['a1', 0, 'd', 'Archive or restore?'], ['a2', 0, 'a', 'Choose Archive and confirm'], ['a3', 0, 'a', 'Open the Archived filter and choose Restore'],
		['d1', 1, 'd', 'Refunded / failed, or older than 1 year?'], ['b1', 1, 'a', 'Show “Only refunded or failed bills, or bills older than 1 year, can be archived.”'],
		['b2', 1, 'a', 'Set Archived_at and Archived_by; hide from customer history'], ['b3', 1, 'a', 'Clear Archived_at and Archived_by'],
		['b4', 1, 'a', 'Refresh the list and stats'], ['e', 0, 'e'],
	], ['s>a1', 'a1>a2|archive', 'a1>a3|restore', 'a2>d1', 'd1>b1|no', 'b1>e', 'd1>b2|yes', 'b2>b4', 'a3>b3', 'b3>b4', 'b4>e']),
];
