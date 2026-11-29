<?php
/**
 * Stripe Checkout (hosted payment page). Test or live depends on the keys in config/stripe.php.
 *
 * Flow
 *  1. customer/checkout.php → POST api/shop/checkout.php (action=session)
 *     payment_create_session() prices the cart HERE, creates a Checkout Session, returns its URL.
 *  2. The browser goes to Stripe's page; the customer pays (test card 4242 4242 4242 4242).
 *  3. Stripe sends them to customer/checkout_return.php?session_id=cs_…
 *     payment_finalize_session() re-reads the session from Stripe (never trusts the URL),
 *     checks it is paid and belongs to this customer, then writes Payment + Payment_Item
 *     (+ Promotion_Redemption) in one transaction. Safe to run twice for the same payment.
 *
 * Requires: composer install (stripe/stripe-php) and config/stripe.php returning
 *   ['secret_key' => 'sk_test_…', 'publishable_key' => 'pk_test_…']
 */
require_once __DIR__ . '/cart.php';

function stripe_config(): ?array
{
	static $cfg = false;
	if ($cfg === false) {
		$root = dirname(__DIR__, 2);
		$file = $root . '/config/stripe.php';
		$cfg = null;
		if (is_file($file) && is_file($root . '/vendor/autoload.php')) {
			$c = require $file;
			if (!empty($c['secret_key']) && !empty($c['publishable_key'])) {
				require_once $root . '/vendor/autoload.php';
				\Stripe\Stripe::setApiKey($c['secret_key']);
				$cfg = $c;
			}
		}
	}
	return $cfg;
}

function stripe_ready(): bool
{
	return stripe_config() !== null;
}

function absolute_url(string $path): string
{
	$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
	return $scheme . '://' . $_SERVER['HTTP_HOST'] . url($path);
}

/**
 * Raised when a paid Pickup order cannot be matched to the cart that was actually charged.
 * It is its own type so the return page can show the prepared message (which carries a support
 * reference) instead of the generic "something went wrong" text.
 */
class PickupSnapshotException extends RuntimeException
{
}

/**
 * Order type is the one place a customer choice reaches the payment layer. Only two values exist,
 * so anything unexpected is rejected rather than quietly coerced. A missing value stays Delivery,
 * which keeps every legacy caller working exactly as before.
 */
function payment_normalize_order_type(mixed $raw): string
{
	if ($raw === null) return 'Delivery';
	if (!is_string($raw)) throw new InvalidArgumentException('That order type isn’t available.');
	$v = trim($raw);
	if ($v === '') return 'Delivery';
	foreach (['Delivery', 'Pickup'] as $type) {
		if (strcasecmp($v, $type) === 0) return $type;
	}
	throw new InvalidArgumentException('That order type isn’t available.');
}

/** The single café a Pickup order collects from, or a clear error. Delivery never calls this. */
function payment_pickup_restaurant(array $sum): int
{
	$cafes = array_values(array_unique(array_column($sum['items'], 'restaurantId')));
	if (count($cafes) !== 1) throw new InvalidArgumentException('Pickup orders can only include items from one café.');
	$id = (int) $cafes[0];
	if ($id <= 0 || !q_one('SELECT 1 FROM Restaurant WHERE Restaurant_ID = ?', [$id])) {
		throw new InvalidArgumentException('That café isn’t available for pickup right now.');
	}
	return $id;
}

/** Step 1: create the Checkout Session for the current cart and return Stripe's payment page URL. */
function payment_create_session(array $user, string $orderType = 'Delivery'): string
{
	if (!stripe_ready()) throw new RuntimeException('Payments are not configured on this server.');
	$uid = (int) $user['User_ID'];
	$orderType = payment_normalize_order_type($orderType);
	$sum = cart_summary($uid);
	if (!$sum['items']) throw new InvalidArgumentException('Your cart is empty.');
	if ($sum['total'] < 2) throw new InvalidArgumentException('Card payments need a total of at least RM2.00. Add another item to continue.');
	if ($orderType === 'Pickup') payment_pickup_restaurant($sum); // fails before any Stripe call
	elseif (!q_one('SELECT 1 FROM User_Address WHERE User_ID = ?', [$uid])) throw new InvalidArgumentException('Add a delivery address before paying.');

	$lines = [];
	foreach ($sum['items'] as $it) {
		$opts = array_filter([$it['sugar'] ? 'Sugar ' . strtolower($it['sugar']) : '', $it['ice'] ? 'Ice ' . strtolower($it['ice']) : '', $it['remark'] ? '"' . $it['remark'] . '"' : '']);
		$lines[] = [
			'quantity'   => (int) $it['quantity'],
			'price_data' => [
				'currency'     => 'myr',
				'unit_amount'  => (int) round($it['unitAmount'] * 100),
				'product_data' => ['name' => $it['itemName'], 'description' => $it['restaurantName'] . ($opts ? ' · ' . implode(', ', $opts) : '')],
			],
		];
	}
	if ($sum['sst'] > 0) {
		$lines[] = ['quantity' => 1, 'price_data' => ['currency' => 'myr', 'unit_amount' => (int) round($sum['sst'] * 100), 'product_data' => ['name' => 'SST (6%)']]];
	}

	$params = [
		'mode'                => 'payment',
		'payment_method_types' => ['card'],
		'line_items'          => $lines,
		'customer_email'      => $user['Email'] ?: null,
		'client_reference_id' => (string) $uid,
		'locale'              => 'en',
		'metadata'            => ['user_id' => (string) $uid, 'promo' => $sum['promo']['code'] ?? '', 'order_type' => $orderType],
		'payment_intent_data' => ['metadata' => ['user_id' => (string) $uid, 'source' => 'cafedash', 'order_type' => $orderType]],
		'success_url'         => absolute_url('customer/checkout_return.php') . '?session_id={CHECKOUT_SESSION_ID}',
		'cancel_url'          => absolute_url('customer/checkout.php') . '?cancelled=1',
	];
	if ($sum['discount'] > 0) {
		// Stripe has no negative line items, so the voucher becomes a one-off coupon for the exact amount.
		$coupon = \Stripe\Coupon::create([
			'amount_off' => (int) round($sum['discount'] * 100), 'currency' => 'myr', 'duration' => 'once',
			'max_redemptions' => 1, 'name' => $sum['promo']['code'] . ' · ' . rtrim(rtrim(number_format($sum['promo']['percent'], 2), '0'), '.') . '% off',
		]);
		$params['discounts'] = [['coupon' => $coupon->id]];
	}
	if (!$params['customer_email']) unset($params['customer_email']);

	$session = \Stripe\Checkout\Session::create($params);
	// Snapshot what is being paid for, so the order matches the charge even if the cart changes meanwhile.
	$_SESSION['checkout_session'] = ['id' => $session->id, 'summary' => $sum, 'order_type' => $orderType];
	return $session->url;
}

/** Step 3: verify the Checkout Session with Stripe and record the order. Returns the Payment_ID. */
function payment_finalize_session(array $user, string $sessionId): int
{
	if (!stripe_ready()) throw new RuntimeException('Payments are not configured on this server.');
	if (!preg_match('/^cs_(test|live)_[A-Za-z0-9]+$/', $sessionId)) throw new InvalidArgumentException('Invalid payment reference.');
	$uid = (int) $user['User_ID'];

	$session = \Stripe\Checkout\Session::retrieve($sessionId);
	if ((string) ($session->metadata['user_id'] ?? '') !== (string) $uid) throw new InvalidArgumentException('This payment belongs to another account.');
	if ($session->payment_status !== 'paid') throw new InvalidArgumentException('Stripe has not confirmed this payment yet. Refresh in a moment.');

	$intentId = is_string($session->payment_intent) ? $session->payment_intent : $session->payment_intent->id;
	$existing = q_one('SELECT Payment_ID FROM Payment WHERE Provider_payment_id = ?', [$intentId]);
	if ($existing) {
		cart_clear();
		return (int) $existing['Payment_ID'];
	}

	// Order type comes from Stripe, which we just fetched with the secret key — never from the URL.
	// A session created before this feature has no key and is a Delivery order, as it always was.
	$orderType = payment_normalize_order_type($session->metadata['order_type'] ?? null);

	$snap = $_SESSION['checkout_session'] ?? null;
	$hasSnap = $snap && ($snap['id'] ?? null) === $sessionId;
	// The snapshot must also agree with Stripe. It is written at session creation and only trusted when
	// it is for this exact Session, so a disagreement means something changed under us — don't guess.
	if ($hasSnap && isset($snap['order_type']) && payment_normalize_order_type($snap['order_type']) !== $orderType) {
		error_log('CafeDash: order type disagrees with Stripe for ' . $sessionId . ' (stripe ' . $orderType . ', snapshot ' . $snap['order_type'] . ')');
		$hasSnap = false;
	}
	// Pickup must never be recorded against a cart we cannot prove was the one charged: the café the
	// customer collects from comes from that cart. Money is already taken, so fail closed and let a
	// human resolve it rather than inventing an order. Delivery keeps its existing fallback below.
	if ($orderType === 'Pickup' && !$hasSnap) {
		// The customer needs something support can look up, so always quote a reference.
		$reference = $intentId !== '' ? $intentId : $sessionId;
		error_log('CafeDash: Pickup finalised without a verified snapshot — session ' . $sessionId . ', intent ' . ($intentId !== '' ? $intentId : '(none)') . ', user ' . $uid);
		throw new PickupSnapshotException('We received your payment, but couldn’t verify your pickup details. Contact us with reference ' . $reference . ' and we’ll sort it out.');
	}
	$sum = $hasSnap ? $snap['summary'] : cart_summary($uid);
	if (!$sum['items']) throw new InvalidArgumentException('We received your payment but lost the cart. Contact us with reference ' . $intentId . '.');
	if ((int) $session->amount_total !== (int) round($sum['total'] * 100)) {
		error_log("CafeDash: amount mismatch for $sessionId — charged {$session->amount_total}, order {$sum['total']}");
	}

	$paymentId = record_paid_order($uid, $sum, $intentId, (int) $session->amount_total, (string) $session->currency, 'card', 'STRIPE', false, $orderType);
	start_order_tracking($paymentId);
	unset($_SESSION['checkout_session']);
	$_SESSION['last_payment_id'] = $paymentId;
	cart_clear();
	return $paymentId;
}

/**
 * Start the order's tracking (and the demo timer) as soon as it is paid, so the 10-second
 * cancel window counts from payment, not from whenever the receipt page happens to load.
 */
function start_order_tracking(int $paymentId): void
{
	try {
		require_once dirname(__DIR__, 2) . '/tracking/bootstrap.php';
		track_ensure_for_payment($paymentId);
	} catch (Throwable $e) {
		error_log('CafeDash: could not start tracking for order #' . $paymentId . ': ' . $e->getMessage());
	}
}

/**
 * A 100% voucher makes the total RM0.00. Stripe cannot charge zero, so the order is placed directly:
 * no card, Provider = VOUCHER. Everything else (items, voucher use, tracking, receipt) works as usual.
 */
function payment_place_free_order(array $user, string $orderType = 'Delivery'): int
{
	$uid = (int) $user['User_ID'];
	$orderType = payment_normalize_order_type($orderType);
	$sum = cart_summary($uid);
	if (!$sum['items']) throw new InvalidArgumentException('Your cart is empty.');
	if ($sum['total'] > 0 || !$sum['promo']) throw new InvalidArgumentException('This order needs a card payment.');
	if ($orderType === 'Pickup') payment_pickup_restaurant($sum);
	elseif (!q_one('SELECT 1 FROM User_Address WHERE User_ID = ?', [$uid])) throw new InvalidArgumentException('Add a delivery address before ordering.');

	$paymentId = record_paid_order($uid, $sum, 'free_' . bin2hex(random_bytes(12)), 0, 'MYR', 'voucher', 'VOUCHER', true, $orderType);
	start_order_tracking($paymentId);
	$_SESSION['last_payment_id'] = $paymentId;
	cart_clear();
	return $paymentId;
}

/**
 * Write Payment + Payment_Item (+ voucher use) in one transaction.
 * $strictVoucher: fail if a points voucher was already spent elsewhere (used for RM0 orders, where
 * nothing has been charged yet; for card payments the money is already taken, so we always record).
 */
function record_paid_order(int $uid, array $sum, string $intentId, int $chargedSen, string $currency, string $type = 'card', string $provider = 'STRIPE', bool $strictVoucher = false, string $orderType = 'Delivery'): int
{
	$orderType = payment_normalize_order_type($orderType);
	$cafes = array_unique(array_column($sum['items'], 'restaurantId'));
	$restaurantId = count($cafes) === 1 ? (int) reset($cafes) : null;
	// Pickup must name a real café, so the collection point is never guessed or left empty.
	if ($orderType === 'Pickup') $restaurantId = payment_pickup_restaurant($sum);

	db()->begin_transaction();
	try {
		q('INSERT INTO Payment (User_ID, Restaurant_ID, Payment_type, Payment_amount, Subtotal_amount, SST_amount, Discount_amount, Promo_ID, Currency, Payment_status, Provider, Provider_payment_id, Paid_at, Order_type)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)', [
			$uid, $restaurantId, $type, round($chargedSen / 100, 2), $sum['subtotal'], $sum['sst'], $sum['discount'], $sum['promo']['id'] ?? null,
			strtoupper($currency), 'SUCCEEDED', $provider, $intentId, $orderType,
		]);
		$paymentId = (int) db()->insert_id;

		foreach ($sum['items'] as $it) {
			q('INSERT INTO Payment_Item (Payment_ID, Food_ID, Item_name, Item_type, Unit_amount, Quantity, Line_total, Sugar_level, Ice_level, Remark)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
				$paymentId, $it['foodId'] ?: null, $it['itemName'], $it['itemType'], (float) $it['unitAmount'], (int) $it['quantity'], (float) $it['lineTotal'],
				$it['sugar'], $it['ice'], $it['remark'],
			]);
		}

		if ($sum['promo']) {
			q('INSERT INTO Promotion_Redemption (Promo_ID, User_ID, Payment_ID, Discount_amount) VALUES (?, ?, ?, ?)', [$sum['promo']['id'], $uid, $paymentId, $sum['discount']]);
			if (!empty($sum['promo']['reward'])) {
				// Points voucher: spend the member's oldest unused one (stock was already counted when they redeemed it).
				$uv = q_one('SELECT User_Voucher_ID FROM User_Voucher WHERE User_ID = ? AND Promo_ID = ? AND Used_at IS NULL ORDER BY Redeemed_at LIMIT 1 FOR UPDATE', [$uid, $sum['promo']['id']]);
				if ($uv) q('UPDATE User_Voucher SET Used_at = NOW(), Used_payment_id = ? WHERE User_Voucher_ID = ?', [$paymentId, (int) $uv['User_Voucher_ID']]);
				elseif ($strictVoucher) throw new InvalidArgumentException('That voucher has already been used.');
			} else {
				q('UPDATE Promotion SET Redemption_count = Redemption_count + 1 WHERE Promo_ID = ?', [$sum['promo']['id']]);
			}
		}
		db()->commit();
		return $paymentId;
	} catch (Throwable $e) {
		db()->rollback();
		throw $e;
	}
}
