// ERD (crow's foot, entity names only) and UML class diagram (all attributes, no operations) for CafeDash.
import { readFileSync } from 'node:fs';
const schema = JSON.parse(readFileSync(new URL('./schema.json', import.meta.url), 'utf8'));
const NAME = {
	user: 'User', user_address: 'User_Address', payment: 'Payment', payment_item: 'Payment_Item', promotion: 'Promotion',
	promotion_redemption: 'Promotion_Redemption', user_voucher: 'User_Voucher', staff: 'Staff', restaurant: 'Restaurant',
	food: 'Food', order_tracking: 'Order_Tracking', order_tracking_item: 'Order_Tracking_Item', order_status_log: 'Order_Status_Log',
	delivery_location: 'Delivery_Location', review: 'Review', chat_thread: 'Chat_Thread', chat_message: 'Chat_Message',
	contact_us: 'Contact_Us', password_resets: 'Password_Resets', restaurant_application: 'Restaurant_Application',
};
// [parent, parentCard, child, childCard, verb]  card: '1' exactly one, '01' zero or one, '0n' zero or many, '1n' one or many
export const REL = [
	['user', '1', 'user_address', '0n', 'saves'],
	['user', '1', 'payment', '0n', 'places'],
	['restaurant', '01', 'payment', '0n', 'receives'],
	['promotion', '01', 'payment', '0n', 'discounts'],
	['staff', '01', 'payment', '0n', 'archives'],
	['payment', '1', 'payment_item', '1n', 'contains'],
	['food', '01', 'payment_item', '0n', 'ordered as'],
	['restaurant', '01', 'food', '0n', 'offers'],
	['payment', '1', 'order_tracking', '01', 'tracked by'],
	['user', '1', 'order_tracking', '0n', 'follows'],
	['restaurant', '01', 'order_tracking', '0n', 'fulfils'],
	['staff', '01', 'order_tracking', '0n', 'delivers / assigns'],
	['user_address', '01', 'order_tracking', '0n', 'delivered to'],
	['order_tracking', '1', 'order_tracking_item', '1n', 'split into'],
	['payment', '1', 'order_tracking_item', '1n', 'has ticket'],
	['restaurant', '1', 'order_tracking_item', '0n', 'prepares'],
	['staff', '01', 'order_tracking_item', '0n', 'updates'],
	['payment', '1', 'order_status_log', '0n', 'logs'],
	['restaurant', '01', 'order_status_log', '0n', 'logged for'],
	['staff', '01', 'order_status_log', '0n', 'changes'],
	['payment', '1', 'delivery_location', '0n', 'traced by'],
	['staff', '1', 'delivery_location', '0n', 'reports'],
	['payment', '1', 'review', '01', 'reviewed in'],
	['user', '1', 'review', '0n', 'writes'],
	['restaurant', '01', 'review', '0n', 'rated in'],
	['staff', '01', 'review', '0n', 'replies / hides'],
	['promotion', '1', 'promotion_redemption', '0n', 'redeemed as'],
	['user', '1', 'promotion_redemption', '0n', 'redeems'],
	['payment', '01', 'promotion_redemption', '0n', 'applies'],
	['promotion', '1', 'user_voucher', '0n', 'issued as'],
	['user', '1', 'user_voucher', '0n', 'owns'],
	['payment', '01', 'user_voucher', '0n', 'uses'],
	['staff', '01', 'promotion', '0n', 'creates'],
	['restaurant', '01', 'staff', '0n', 'employs'],
	['payment', '1', 'chat_thread', '0n', 'discussed in'],
	['user', '1', 'chat_thread', '0n', 'opens'],
	['restaurant', '01', 'chat_thread', '0n', 'joins'],
	['staff', '01', 'chat_thread', '0n', 'joins as driver'],
	['chat_thread', '1', 'chat_message', '0n', 'holds'],
	['staff', '01', 'chat_message', '0n', 'sends'],
	['user', '01', 'contact_us', '0n', 'sends'],
	['user', '1', 'password_resets', '0n', 'requests'],
	['restaurant', '01', 'restaurant_application', '01', 'created from'],
	['staff', '01', 'restaurant_application', '0n', 'reviews'],
];
const L = { '1': '||', '01': '|o', '0n': '}o', '1n': '}|' };
const R = { '1': '||', '01': 'o|', '0n': 'o{', '1n': '|{' };
const ercss = '.er.relationshipLine{stroke:#222 !important;stroke-width:1.4px !important} .er.entityLabel, .entityLabel{font-size:26px !important;font-weight:bold} .er.relationshipLabel, .relationshipLabel, .edgeLabel{font-size:20px !important}';
const erd = `erDiagram
${Object.values(NAME).map((n) => `  ${n} {\n  }`).join('\n')}
${REL.map(([a, ca, b, cb, v]) => `  ${NAME[a]} ${L[ca]}--${R[cb]} ${NAME[b]} : "${v}"`).join('\n')}`;

// FKs enforced in code rather than by a DB constraint
const LOGICAL_FK = { payment: ['Promo_ID', 'Archived_by'], contact_us: ['User_ID'], password_resets: ['user_id'] };
const isFk = (t, c) => schema[t].fks.some((f) => f.c === c) || (LOGICAL_FK[t] || []).includes(c);
const UML = { '1': '1', '01': '0..1', '0n': '0..*', '1n': '1..*' };
const type = (t) => t.replace(/\(.*$/, '').replace(/^enum$/, 'enum').replace(/ unsigned/, '');
const cls = `classDiagram
${Object.entries(NAME).map(([t, n]) => `  class ${n} {\n${schema[t].cols.map((c) => `    ${c.n} : ${type(c.t)}${c.k === 'PRI' ? ' «PK»' : ''}${isFk(t, c.n) ? ' «FK»' : ''}`).join('\n')}\n  }`).join('\n')}
${REL.map(([a, ca, b, cb, v]) => `  ${NAME[a]} "${UML[ca]}" -- "${UML[cb]}" ${NAME[b]}`).join('\n')}`;

export default [
	{ name: 'ERD_CafeDash', elk: 'BRANDES_KOEPF', width: 2600, css: ercss, fontSize: 24, code: erd },
	{ name: 'Class_Diagram_CafeDash', elk: 'BRANDES_KOEPF', width: 3000, fontSize: 16, css: '.relation{stroke:#222 !important;stroke-width:1.3px !important}', code: cls },
];
