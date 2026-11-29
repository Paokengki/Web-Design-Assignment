<?php
/**
 * Pick-up collection-code configuration — SAMPLE FILE.
 *
 * Copy this file to config/pickup.php and paste in a real key:
 *
 *     copy config\pickup.sample.php config\pickup.php
 *     php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
 *
 * config/pickup.php is listed in .gitignore and must NEVER be committed.
 * This sample file IS committed, so it must never contain a real key.
 *
 * WHY A SEPARATE FILE AT ALL
 *   The collection code hash is a keyed HMAC. The guarantee it provides is
 *   "a database dump is useless without the key". That guarantee only holds if the
 *   key lives OUTSIDE the database — here, in a gitignored file on the web server.
 *   If the key were stored in a table, a leaked dump would contain both the hash and
 *   the key, and the hash would be exactly as good as the plaintext code.
 *
 * WHY 32 BYTES (64 HEX CHARACTERS)
 *   An 8-character code from a 32-symbol alphabet has about 1.1e12 possible values.
 *   An unkeyed SHA-256 of such a code is not a secret at all: a single modern GPU
 *   can try 1e10–1e11 candidates per second, so the entire keyspace falls in under
 *   two minutes and the hash becomes an encoding, not a defence. The HMAC key is
 *   what makes the search impossible — without it there is no candidate to test.
 *   32 random bytes is 256 bits, which is far beyond brute force.
 *
 * WHAT HAPPENS IF THIS FILE IS MISSING OR WRONG
 *   Fail closed. tracking/collection.php throws PickupConfigException, the minting
 *   path refuses to run, and pick-up orders stay at Preparing rather than silently
 *   falling back to an unkeyed hash. Delivery is completely unaffected: nothing on
 *   the delivery path ever loads this file.
 *
 * NOT A STRIPE SETTING
 *   Stripe keys live in config/stripe.php. This file is unrelated to payments.
 */

return [
	/**
	 * HMAC-SHA256 key for the collection-code hash.
	 * Must be 64 hex characters (32 bytes). Generate with:
	 *     php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
	 *
	 * Use a DIFFERENT key on every machine (dev, staging, production). A code hash
	 * issued on one machine will not verify on another, which is correct: codes are
	 * short-lived and machine-local.
	 */
	'code_key' => '',

	/**
	 * Code format. Apostrophes, 0/O and 1/I/L are deliberately absent so a code read
	 * aloud at a counter cannot be mistyped.
	 */
	'code_length'   => 8,
	'code_alphabet' => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',

	/**
	 * Failed-verification limit, per ORDER (not per session, not per staff member).
	 * A customer who genuinely mistypes is unaffected. Changing these does not
	 * require a migration — the columns already exist.
	 */
	'max_attempts'     => 5,
	'lockout_minutes'  => 15,

	/**
	 * How long an order may sit at "Ready for Collection" before the Manager board
	 * flags it. A warning only: nothing is ever auto-cancelled or auto-refunded.
	 */
	'stale_hours' => 2,
];
