// Data Flow Diagrams (Gane & Sarson): Context Diagram, Diagram 0, and Diagram 1 for each Level-0 process.
const css = '.node hr{margin:5px -10px;border:0;border-top:1.6px solid #222} .edgeLabel{font-size:15px} .node.store foreignObject div{white-space:nowrap !important;max-width:none !important}';
const head = `flowchart LR
  classDef store fill:#ffffff,stroke:#222,stroke-width:1.6px
  classDef proc fill:#eef3fb,stroke:#222,stroke-width:1.6px
  classDef ent fill:#f1f1f1,stroke:#222,stroke-width:2.2px`;
const headTB = head.replace('flowchart LR', 'flowchart TB');

// Data stores (same numbering in every diagram)
const STORES = {
	D1: 'User', D2: 'User_Address', D3: 'Payment', D4: 'Payment_Item', D5: 'Promotion', D6: 'Promotion_Redemption',
	D7: 'User_Voucher', D8: 'Staff', D9: 'Restaurant', D10: 'Food', D11: 'Order_Tracking', D12: 'Order_Tracking_Item',
	D13: 'Order_Status_Log', D14: 'Delivery_Location', D15: 'Review',
};
const S = (id, alias = id) => `  ${alias}["<span class='sid'>${id}</span>&nbsp;&nbsp;&nbsp;&nbsp;${STORES[id]}"]:::store`;
const P = (num, name, alias) => `  ${alias || 'P' + num.replace('.', '_')}("<b>${num}</b><hr>${name}"):::proc`;
const E = (alias, name) => `  ${alias}["${name}"]:::ent`;


const ENT = { CUS: 'Customer', MGR: 'Manager', SA: 'Super Admin', KIT: 'Kitchen Staff', COU: 'Courier', STR: 'Stripe Payment Gateway' };
const D0 = [
	['1.0', 'Manage Customer Profile & Loyalty', [
		['CUS', '>', 'profile details, addresses, redemption request'], ['CUS', '<', 'profile & points summary'],
		['D1', '<>', 'account details'], ['D2', '<>', 'address details'], ['D3', '>', 'completed orders (points)'], ['D7', '<>', 'reward vouchers']]],
	['2.0', 'Manage Promotional Vouchers & Discounts', [
		['MGR', '>', 'promotion details'], ['MGR', '<', 'promotion board'], ['D5', '<>', 'promotion records']]],
	['3.0', 'Manage Admin Users & Staff', [
		['SA', '>', 'staff details, role & status'], ['SA', '<', 'staff list, temporary password'], ['MGR', '>', 'member status'],
		['D8', '<>', 'staff records'], ['D1', '<>', 'member status']]],
	['4.0', 'Manage Shopping Cart & Order Placement', [
		['CUS', '>', 'cart items, promo code'], ['CUS', '<', 'cart summary, receipt'], ['STR', '<', 'payment request'], ['STR', '>', 'payment confirmation'],
		['D10', '>', 'dish & price'], ['D5', '>', 'promotion rules'], ['D3', '<', 'payment record'], ['D4', '<', 'order items'], ['D11', '<', 'new order']]],
	['5.0', 'Manage Delivery & Driver Dispatch', [
		['MGR', '>', 'courier assignment / removal'], ['MGR', '<', 'ready orders, active deliveries'], ['COU', '>', 'delivery progress'], ['COU', '<', 'assigned deliveries'],
		['CUS', '<', 'order status & live location'], ['D8', '>', 'available couriers'], ['D11', '<>', 'courier & status'], ['D13', '<', 'status history']]],
	['6.0', 'Process Kitchen Orders', [
		['KIT', '>', 'preparation status, cancel reason'], ['KIT', '<', 'kitchen tickets'], ['STR', '<', 'refund request'],
		['D12', '<>', 'ticket status'], ['D11', '<>', 'order status'], ['D13', '<', 'status history'], ['D3', '<', 'refund record']]],
	['7.0', 'Manage Food Menu & Category', [
		['MGR', '>', 'dish details, availability'], ['MGR', '<', 'menu list'], ['CUS', '<', 'menu, search results'],
		['D9', '>', 'café details'], ['D10', '<>', 'dish records']]],
	['8.0', 'Manage Feedback & Ratings', [
		['CUS', '>', 'rating & review'], ['CUS', '<', 'review status & reply'], ['MGR', '>', 'reply, issue status, hide'], ['MGR', '<', 'review list'],
		['D15', '<>', 'review records'], ['D9', '<', 'café rating']]],
	['9.0', 'Manage Bills & Order History', [
		['CUS', '>', 'history filters'], ['CUS', '<', 'order history & receipts'], ['MGR', '>', 'bill search, note, archive'], ['MGR', '<', 'bill list & receipt'],
		['D3', '<>', 'bill records'], ['D4', '>', 'receipt items']]],
];
// '>' = flows into the process, '<' = flows out of the process, '<>' = both ways
// who: entity alias (CUS...), store id (D1...), or 'P:8.1' for another sub-process
function clusters(name, procs, cols, legendExtra = '') {
	const seen = new Set();
	const blocks = procs.map(([num, title, flows], i) => {
		const k = i + 1, p = 'P' + k;
		const lines = [head, `  ${p}("<b>${num}</b><hr>${title}"):::proc`];
		const made = new Set();
		for (const [who, dir, label] of flows) {
			const a = who.replace(/[^A-Za-z0-9]/g, '_') + '_' + k;
			if (!made.has(who)) {
				made.add(who);
				const dup = seen.has(who) ? ' *' : '';
				seen.add(who);
				if (who.startsWith('P:')) {
					const ref = procs.find((x) => x[0] === who.slice(2));
					lines.push(`  ${a}("<b>${who.slice(2)}</b><hr>${ref ? ref[1] : 'Submit / Edit / Hide Review'} *"):::proc`);
				} else if (STORES[who]) lines.push(`  ${a}["<span class='sid'>${who}</span>&nbsp;&nbsp;&nbsp;&nbsp;${STORES[who]}${dup}"]:::store`);
				else lines.push(`  ${a}["${ENT[who]}${dup}"]:::ent`);
			}
			// inputs flow in from the left, outputs and two-way stores sit on the right
			if (dir === '<>') lines.push(`  ${p} <-->|"${label}"| ${a}`);
			else if (dir === '>') lines.push(`  ${a} -->|"${label}"| ${p}`);
			else lines.push(`  ${p} -->|"${label}"| ${a}`);
		}
		return lines.join('\n');
	});
	return { name, width: 2400, css, rankSpacing: 70, nodeSpacing: 18, fontSize: 17, blocks, cols,
		legend: '* External entity, data store or process repeated to avoid crossing flow lines (Gane &amp; Sarson duplicate symbol).' + legendExtra };
}
const diagram0 = () => clusters('DFD_Diagram_0', D0, 3);

const D1 = [
	['1', [
		['1.1', 'Register Customer Account', [['CUS', '>', 'registration details'], ['CUS', '<', 'registration result'], ['D1', '<>', 'email check, new account']]],
		['1.2', 'View Profile, Addresses & Points', [['CUS', '>', 'profile request'], ['CUS', '<', 'profile, addresses & points'], ['D1', '>', 'account details'], ['D2', '>', 'saved addresses'], ['D3', '>', 'completed orders']]],
		['1.3', 'Update Profile & Delivery Addresses', [['CUS', '>', 'updated profile / address'], ['CUS', '<', 'update result'], ['D1', '<>', 'account details'], ['D2', '<>', 'address details']]],
		['1.4', 'Deactivate Account', [['CUS', '>', 'password confirmation'], ['CUS', '<', 'deactivation result'], ['D1', '<>', 'password check, deactivated status']]],
		['1.5', 'Redeem Points for Reward Voucher', [['CUS', '>', 'selected reward'], ['CUS', '<', 'voucher & new balance'], ['D5', '>', 'reward voucher & cost'], ['D3', '>', 'points earned'], ['D7', '<>', 'points spent, redeemed voucher']]],
	]],
	['2', [
		['2.1', 'Create Promotion', [['MGR', '>', 'promotion details'], ['MGR', '<', 'create result'], ['D5', '<>', 'code check, new promotion']]],
		['2.2', 'View Promotion Board', [['MGR', '>', 'filters & search'], ['MGR', '<', 'promotion board'], ['CUS', '<', 'available vouchers'], ['D5', '>', 'promotion records'], ['D6', '>', 'redemption counts']]],
		['2.3', 'Update / Pause Promotion', [['MGR', '>', 'changed details / pause'], ['MGR', '<', 'update result'], ['D5', '<>', 'promotion record']]],
		['2.4', 'Delete Promotion', [['MGR', '>', 'delete confirmation'], ['MGR', '<', 'delete result'], ['D6', '>', 'usage check'], ['D5', '<', 'removed promotion']]],
	]],
	['3', [
		['3.1', 'Create Staff Account', [['SA', '>', 'staff details & role'], ['SA', '<', 'temporary password'], ['D9', '>', 'café list'], ['D8', '<>', 'email check, new staff']]],
		['3.2', 'Search & View Users', [['SA', '>', 'search & filters'], ['SA', '<', 'staff list'], ['MGR', '>', 'member search'], ['MGR', '<', 'member list'], ['D8', '>', 'staff records'], ['D1', '>', 'member records']]],
		['3.3', 'Update Staff Role & Details', [['SA', '>', 'new role / contact / reset'], ['SA', '<', 'update result, new password'], ['D8', '<>', 'staff record']]],
		['3.4', 'Suspend / Deactivate Account', [['SA', '>', 'staff status'], ['SA', '<', 'status result'], ['MGR', '>', 'member status'], ['D8', '<', 'staff status'], ['D1', '<', 'member status']]],
	]],
	['4', [
		['4.1', 'Add Item to Cart', [['CUS', '>', 'dish, options, quantity'], ['CUS', '<', 'cart updated'], ['D10', '>', 'dish & availability']]],
		['4.2', 'View Cart Summary', [['CUS', '>', 'cart request, promo code'], ['CUS', '<', 'cart summary'], ['D10', '>', 'current prices'], ['D5', '>', 'promotion rules']]],
		['4.3', 'Update Item Quantity', [['CUS', '>', 'new quantity'], ['CUS', '<', 'updated cart']]],
		['4.4', 'Remove Item / Clear Cart', [['CUS', '>', 'remove / clear request'], ['CUS', '<', 'updated cart']]],
		['4.5', 'Check Out & Place Order', [['CUS', '>', 'order type & address'], ['CUS', '<', 'order confirmation'], ['STR', '>', 'payment confirmation'], ['STR', '<', 'payment request'], ['D3', '<', 'payment record'], ['D4', '<', 'order items'], ['D11', '<', 'new order']]],
	]],
	['5', [
		['5.1', 'Assign Courier to Order', [['MGR', '>', 'selected courier'], ['MGR', '<', 'assign result'], ['D8', '>', 'available couriers'], ['D11', '<>', 'ready order, courier & Assigned'], ['D13', '<', 'status history']]],
		['5.2', 'View Delivery Details', [['MGR', '>', 'delivery request'], ['MGR', '<', 'active deliveries'], ['COU', '>', 'delivery request'], ['COU', '<', 'delivery details'], ['D11', '>', 'delivery details']]],
		['5.3', 'Update Delivery Progress', [['COU', '>', 'new status'], ['COU', '<', 'update result'], ['D11', '<>', 'order status'], ['D13', '<', 'status history']]],
		['5.4', 'Remove / Reassign Courier', [['MGR', '>', 'removal reason'], ['MGR', '<', 'removal result'], ['D11', '<>', 'courier cleared'], ['D13', '<', 'reason']]],
		['5.5', 'Show Live Delivery Tracking', [['CUS', '>', 'tracking request'], ['CUS', '<', 'live map & ETA'], ['COU', '>', 'courier location'], ['D11', '>', 'status & positions'], ['D14', '<>', 'location trail']]],
	]],
	['6', [
		['6.1', 'Generate Kitchen Ticket', [['D3', '>', 'paid order'], ['D4', '>', 'ordered items'], ['D11', '<', 'Pending order'], ['D12', '<', 'ticket per café']]],
		['6.2', 'View Kitchen Queue', [['KIT', '>', 'queue request'], ['KIT', '<', 'kitchen tickets'], ['D12', '>', 'tickets'], ['D4', '>', 'items & options']]],
		['6.3', 'Update Preparation Status', [['KIT', '>', 'new status'], ['KIT', '<', 'update result'], ['D12', '<>', 'ticket status'], ['D11', '<', 'derived order status'], ['D13', '<', 'status history']]],
		['6.4', 'Cancel Ticket with Reason', [['KIT', '>', 'cancel reason'], ['KIT', '<', 'cancel result'], ['STR', '<', 'refund request'], ['STR', '>', 'refund confirmation'], ['D3', '<', 'Refunded'], ['D11', '<>', 'order status, Cancelled'], ['D13', '<', 'reason']]],
	]],
	['7', [
		['7.1', 'Add Food Item', [['MGR', '>', 'dish details & photo'], ['MGR', '<', 'save result'], ['D9', '>', 'café'], ['D10', '<', 'new dish']]],
		['7.2', 'Browse & Search Menu', [['CUS', '>', 'keyword, category'], ['CUS', '<', 'menu & search results'], ['MGR', '>', 'menu filter'], ['MGR', '<', 'menu list'], ['D9', '>', 'cafés'], ['D10', '>', 'dishes']]],
		['7.3', 'Edit Food Item & Availability', [['MGR', '>', 'changed details, In stock / Sold out'], ['MGR', '<', 'save result'], ['D10', '<>', 'dish record']]],
		['7.4', 'Delete Food Item', [['MGR', '>', 'delete confirmation'], ['MGR', '<', 'delete result'], ['D10', '<', 'removed dish']]],
	]],
	['8', [
		['8.1', 'Submit Rating & Review', [['CUS', '>', 'rating & comment'], ['CUS', '<', 'submit result'], ['D3', '>', 'delivered order'], ['D15', '<', 'new review']]],
		['8.2', 'View Reviews', [['CUS', '>', 'my reviews request'], ['CUS', '<', 'own reviews & replies'], ['MGR', '>', 'filters'], ['MGR', '<', 'review list & stats'], ['D15', '>', 'reviews']]],
		['8.3', 'Edit Review / Reply & Set Status', [['CUS', '>', 'edited review'], ['CUS', '<', 'edit result'], ['MGR', '>', 'reply, issue status'], ['MGR', '<', 'save result'], ['D15', '<>', 'review record']]],
		['8.4', 'Hide / Restore Review', [['MGR', '>', 'hide / restore'], ['MGR', '<', 'visibility result'], ['D15', '<', 'hidden flag']]],
		['8.5', 'Recalculate Café Rating', [['P:8.1 / 8.3 / 8.4', '>', 'review changed'], ['D15', '>', 'visible ratings'], ['D9', '<', 'average rating & count']]],
	]],
	['9', [
		['9.1', 'Generate Receipt Snapshot', [['CUS', '>', 'checkout completed'], ['CUS', '<', 'receipt'], ['D10', '>', 'dish names & prices'], ['D3', '<', 'bill header'], ['D4', '<', 'bill lines']]],
		['9.2', 'Search & View Bills', [['CUS', '>', 'history filters'], ['CUS', '<', 'order history & receipts'], ['MGR', '>', 'order ID, customer, status, dates'], ['MGR', '<', 'bill list & receipt'], ['D3', '>', 'bills'], ['D4', '>', 'receipt items']]],
		['9.3', 'Update Billing Note / Re-issue Receipt', [['MGR', '>', 'billing note, re-issue'], ['MGR', '<', 'update result'], ['D3', '<>', 'bill record']]],
		['9.4', 'Archive / Restore Bill', [['MGR', '>', 'archive / restore'], ['MGR', '<', 'archive result'], ['D3', '<>', 'archived flag']]],
	]],
];

export default [
	// ------------------------------------------------------------------ CONTEXT
	{
		name: 'DFD_Context_Diagram', width: 1700, css, rankSpacing: 120, nodeSpacing: 40, code: `${head}
${E('CUS', 'Customer')}
${E('MGR', 'Manager')}
${E('SA', 'Super Admin')}
${E('KIT', 'Kitchen Staff')}
${E('COU', 'Courier')}
${E('STR', 'Stripe Payment Gateway')}
  SYS("<b>0</b><hr>CafeDash Food Ordering System"):::proc
  CUS -->|"registration & profile details, delivery addresses, reward redemption, cart items, promo code, reviews, order history filters"| SYS
  SYS -->|"profile & points summary, menus, cart summary, order status & live location, receipts, review replies"| CUS
  MGR -->|"promotion details, member status, courier assignment, dish details, review replies, bill notes & archive"| SYS
  SYS -->|"promotion board, member list, ready orders, menu list, review list, bill list"| MGR
  SA -->|"staff details, role & status changes, password resets"| SYS
  SYS -->|"staff list, temporary passwords"| SA
  KIT -->|"preparation status, ticket cancel reason"| SYS
  SYS -->|"kitchen tickets"| KIT
  COU -->|"delivery progress, courier location"| SYS
  SYS -->|"assigned deliveries"| COU
  SYS -->|"payment & refund requests"| STR
  STR -->|"payment & refund confirmations"| SYS`,
	},

	// ------------------------------------------------------------------ DIAGRAM 0
	// Drawn as one cluster per process. Entities and stores that appear more than once are
	// repeated next to the process that uses them and marked with * (Gane & Sarson duplicate symbol).
	diagram0(),

	// ------------------------------------------------------------------ DIAGRAM 1 (one per Level-0 process)
	...D1.map(([n, procs, extra]) => clusters('DFD_Diagram_1_Process_' + n, procs, 2, extra || '')),
];
