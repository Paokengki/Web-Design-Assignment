<?php
/**
 * Bills & receipts (AJAX). Managers + Super Admins.
 * A bill is the receipt snapshot stored when a customer checks out (Payment + Payment_Item).
 *
 * POST action = list | detail | update | archive | restore
 *   list:    filters q (order ID, customer name or email), status, from, to, archived (0 = active, 1 = archived), sort, page
 *   detail:  Payment_ID                       the bill with its items
 *   update:  Payment_ID, Billing_note, [Reissue = 1]   admin billing note; optionally mark the receipt as re-issued
 *   archive: Payment_ID                       soft delete — only refunded / failed bills, or bills older than 1 year
 *   restore: Payment_ID                       undo an archive
 */
require __DIR__ . '/../../app/bootstrap.php';

$action = api_start();
$me = require_staff(ADMIN_ROLES);
const BILLS_PER_PAGE = 10;
const BILL_STATUSES = ['SUCCEEDED', 'PENDING', 'FAILED', 'REFUNDED'];
const BILL_RETENTION_DAYS = 365;

const BILL_SELECT = "SELECT p.Payment_ID, p.User_ID, p.Payment_type, p.Payment_amount, p.Subtotal_amount, p.SST_amount, p.Discount_amount,
	p.Payment_status, p.Provider, p.Order_type, p.Created_at, p.Paid_at, p.Completed_at, p.Refund_amount, p.Refunded_at,
	p.Billing_note, p.Receipt_reissued_at, p.Archived_at,
	u.User_Name AS customer, u.Email AS customer_email,
	COALESCE(r.Name, 'Multiple cafés') AS cafe_name, pr.Code AS promo_code, ar.Name AS archived_by_name,
	(SELECT COUNT(*) FROM Payment_Item pi WHERE pi.Payment_ID = p.Payment_ID) AS item_count
	FROM Payment p
	JOIN User u ON u.User_ID = p.User_ID
	LEFT JOIN Restaurant r ON r.Restaurant_ID = p.Restaurant_ID
	LEFT JOIN Promotion pr ON pr.Promo_ID = p.Promo_ID
	LEFT JOIN Staff ar ON ar.Staff_ID = p.Archived_by";

function bill_row(int $id): array
{
	$b = q_one(BILL_SELECT . ' WHERE p.Payment_ID = ?', [$id]);
	if (!$b) json_out(false, null, 'Bill not found.', 404);
	return $b;
}

/** Why a bill may not be archived yet, or null when it may. */
function bill_archive_block(array $b): ?string
{
	if ($b['Archived_at']) return 'This bill is already archived.';
	$old = strtotime($b['Created_at']) < time() - BILL_RETENTION_DAYS * 86400;
	if (in_array($b['Payment_status'], ['REFUNDED', 'FAILED'], true) || $old) return null;
	return 'Only refunded or failed bills, or bills older than 1 year, can be archived.';
}

switch ($action) {
	case 'list':
		$where = [input('archived') === '1' ? 'p.Archived_at IS NOT NULL' : 'p.Archived_at IS NULL'];
		$params = [];
		if (($qtext = ltrim(input('q'), '#')) !== '') {
			if (ctype_digit($qtext)) {
				$where[] = 'p.Payment_ID = ?';
				$params[] = (int) $qtext;
			} else {
				$like = '%' . addcslashes($qtext, '%_\\') . '%';
				$where[] = '(u.User_Name LIKE ? OR u.Email LIKE ?)';
				array_push($params, $like, $like);
			}
		}
		if (in_array(input('status'), BILL_STATUSES, true)) {
			$where[] = 'p.Payment_status = ?';
			$params[] = input('status');
		}
		$from = DateTime::createFromFormat('!Y-m-d', input('from'));
		$to = DateTime::createFromFormat('!Y-m-d', input('to'));
		if ($from && $to && $from > $to) json_out(false, ['fields' => ['to' => 'The end date is before the start date.']], 'The end date is before the start date.', 422);
		if ($from) { $where[] = 'p.Created_at >= ?'; $params[] = $from->format('Y-m-d 00:00:00'); }
		if ($to) { $where[] = 'p.Created_at <= ?'; $params[] = $to->format('Y-m-d 23:59:59'); }
		// whitelist: the sort key never reaches SQL as user text
		$sorts = [
			'newest'  => 'p.Created_at DESC, p.Payment_ID DESC',
			'oldest'  => 'p.Created_at ASC, p.Payment_ID ASC',
			'highest' => 'p.Payment_amount DESC, p.Created_at DESC',
			'lowest'  => 'p.Payment_amount ASC, p.Created_at DESC',
		];
		$order = $sorts[input('sort')] ?? $sorts['newest'];
		$w = implode(' AND ', $where);

		$total = (int) q_one("SELECT COUNT(*) c FROM Payment p JOIN User u ON u.User_ID = p.User_ID WHERE $w", $params)['c'];
		$pages = max(1, (int) ceil($total / BILLS_PER_PAGE));
		$page = min($pages, max(1, (int) input('page', '1')));
		$rows = q_all(BILL_SELECT . " WHERE $w ORDER BY $order LIMIT " . BILLS_PER_PAGE . ' OFFSET ' . (($page - 1) * BILLS_PER_PAGE), $params);

		$s = q_one("SELECT SUM(Archived_at IS NULL) active, SUM(Archived_at IS NULL AND Payment_status = 'SUCCEEDED') paid,
			COALESCE(SUM(CASE WHEN Archived_at IS NULL AND Payment_status = 'SUCCEEDED' THEN Payment_amount END), 0) revenue,
			SUM(Payment_status = 'REFUNDED') refunded, SUM(Archived_at IS NOT NULL) archived FROM Payment");
		json_out(true, ['rows' => $rows, 'total' => $total, 'page' => $page, 'pages' => $pages, 'per_page' => BILLS_PER_PAGE,
			'stats' => ['active' => (int) $s['active'], 'paid' => (int) $s['paid'], 'revenue' => round((float) $s['revenue'], 2),
				'refunded' => (int) $s['refunded'], 'archived' => (int) $s['archived']]]);

	case 'detail':
		$b = bill_row((int) input('Payment_ID'));
		$b['items'] = q_all('SELECT Item_name, Item_type, Unit_amount, Quantity, Line_total, Sugar_level, Ice_level, Remark
			FROM Payment_Item WHERE Payment_ID = ? ORDER BY Payment_Item_ID', [(int) $b['Payment_ID']]);
		$b['can_archive'] = bill_archive_block($b) === null;
		json_out(true, $b);

	case 'update':
		$b = bill_row((int) input('Payment_ID'));
		if ($b['Archived_at']) json_out(false, null, 'Restore this bill before editing it.', 422);
		$note = input('Billing_note');
		$reissue = input('Reissue') === '1';
		$e = [];
		if (mb_strlen($note) > 255) $e['Billing_note'] = 'Keep the note under 255 characters.';
		elseif ($note !== '' && mb_strlen($note) < 3) $e['Billing_note'] = 'Write at least 3 characters, or leave it empty.';
		if ($reissue && $b['Payment_status'] !== 'SUCCEEDED') $e['Reissue'] = 'Only paid bills can have their receipt re-issued.';
		if (!$e && $note === (string) $b['Billing_note'] && !$reissue) $e['Billing_note'] = 'Nothing changed. Edit the note or tick “Re-issue receipt”.';
		if ($e) json_out(false, ['fields' => $e], reset($e), 422);
		q('UPDATE Payment SET Billing_note = ?, Receipt_reissued_at = IF(?, NOW(), Receipt_reissued_at) WHERE Payment_ID = ?',
			[$note === '' ? null : $note, $reissue ? 1 : 0, (int) $b['Payment_ID']]);
		json_out(true, bill_row((int) $b['Payment_ID']), $reissue ? 'Bill updated and receipt re-issued.' : 'Bill updated.');

	case 'archive':
		$b = bill_row((int) input('Payment_ID'));
		if (($why = bill_archive_block($b)) !== null) json_out(false, null, $why, 422);
		q('UPDATE Payment SET Archived_at = NOW(), Archived_by = ? WHERE Payment_ID = ?', [(int) $me['Staff_ID'], (int) $b['Payment_ID']]);
		json_out(true, bill_row((int) $b['Payment_ID']), 'Bill #' . $b['Payment_ID'] . ' archived.');

	case 'restore':
		$b = bill_row((int) input('Payment_ID'));
		if (!$b['Archived_at']) json_out(false, null, 'This bill is not archived.', 422);
		q('UPDATE Payment SET Archived_at = NULL, Archived_by = NULL WHERE Payment_ID = ?', [(int) $b['Payment_ID']]);
		json_out(true, bill_row((int) $b['Payment_ID']), 'Bill #' . $b['Payment_ID'] . ' restored.');

	default:
		json_out(false, null, 'Unknown action.', 400);
}
