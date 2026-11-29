<?php
/**
 * Session role isolation — Customer XOR Staff.
 *
 * THIS FILE HAS NO DEPENDENCIES AND NO `declare(strict_types=1)`.
 * It is included both by app/bootstrap.php (which does declare strict_types) and by
 * the legacy base.php (which cannot include bootstrap.php). Keep it free of requires,
 * of any output, and of any top-level side effect other than defining functions.
 *
 * Why this exists: every page on this origin shares one PHPSESSID cookie, and the two
 * identity keys (user_id, staff_id) used to be written independently. Signing in as
 * staff left user_id alive; signing in as a customer left staff_id alive. A session
 * could therefore hold both and satisfy BOTH require_customer() and require_staff().
 * That is not a legitimate state, and it would let a staff member read customer-only
 * session state (e.g. a future Pickup Code).
 *
 * These helpers are the ONLY place that writes an identity key.
 *
 * Contract for every helper:
 *   - it clears the OTHER role's identity plus that role's transient state,
 *   - it writes this role's identity,
 *   - it does NOT call session_regenerate_id(). Every call site already regenerates
 *     immediately before, and a second rotation there would discard the state the
 *     surrounding flow depends on.
 *
 * Admin is deliberately untouched. admin/base.php is a separate, older subsystem with
 * its own $_SESSION['admin_id'] / ['admin_name']. No helper here clears those, so an
 * admin console session survives any customer or staff sign-in or sign-out.
 */

if (!function_exists('session_clear_customer')) {
	/** Customer-only session keys: identity, basket, checkout state, order notices. */
	function session_clear_customer(): void
	{
		unset(
			$_SESSION['user_id'],
			$_SESSION['User_name'],
			$_SESSION['cart'],
			$_SESSION['promo_code'],
			$_SESSION['checkout_session'],
			$_SESSION['login_attempts'],
			$_SESSION['last_payment_id'],
			$_SESSION['pickup']
		);
	}
}

if (!function_exists('session_clear_staff')) {
	/** Staff-only session keys: identity and the per-page throttles. */
	function session_clear_staff(): void
	{
		unset(
			$_SESSION['staff_id'],
			$_SESSION['staff_attempts'],
			$_SESSION['kitchen_attempts'],
			$_SESSION['courier_attempts']
		);
	}
}

if (!function_exists('session_become_customer')) {
	/**
	 * Make this session a Customer session.
	 * Call AFTER session_regenerate_id(true), immediately before redirecting.
	 *
	 * $userName is kept because the older Customer pages greet people by
	 * $_SESSION['User_name'] rather than re-reading the row.
	 */
	function session_become_customer(int $userId, string $userName): void
	{
		session_clear_staff();
		$_SESSION['user_id']   = $userId;
		$_SESSION['User_name'] = $userName;
	}
}

if (!function_exists('session_become_staff')) {
	/** Make this session a Staff session. Call AFTER session_regenerate_id(true). */
	function session_become_staff(int $staffId): void
	{
		session_clear_customer();
		$_SESSION['staff_id'] = $staffId;
	}
}

if (!function_exists('session_end_customer')) {
	/** End a Customer session, leaving any Staff or Admin identity in place. */
	function session_end_customer(): void
	{
		session_clear_customer();
	}
}

if (!function_exists('session_end_staff')) {
	/** End a Staff session, leaving any Customer or Admin identity in place. */
	function session_end_staff(): void
	{
		session_clear_staff();
	}
}
