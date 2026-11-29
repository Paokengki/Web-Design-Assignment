-- ============================================================================
-- CafeDash v9 migration — Pick-up orders (Phase 1: database foundation)
-- Run AFTER migration_v4 (tracking) and migration_v8 (delivery chat / demo).
-- Additive only. Safe to re-run on MariaDB 10.4 / XAMPP.
--
-- ============================================================================
-- SELECT THE TARGET DATABASE BEFORE YOU RUN THIS. IT IS NOT HARD-CODED.
-- ============================================================================
--
-- This file deliberately contains NO `USE ...;` statement. The database you are
-- about to ALTER is the one YOU select, so a typo in a command line can never end
-- up modifying the wrong schema. Choose exactly ONE of the three methods below.
--
--   METHOD 1 — name the database on the command line (recommended):
--
--       C:\xampp\mysql\bin\mysql.exe -uroot cafedash_db < SQL\migration_v9_pickup.sql
--
--   METHOD 2 — type the USE statement yourself, then paste the body:
--
--       mysql -uroot
--       MariaDB [(none)]> USE cafedash_db;
--       MariaDB [cafedash_db]> SOURCE D:/Assignment/Mini Project/SQL/migration_v9_pickup.sql;
--
--   METHOD 3 — phpMyAdmin: click the database in the left sidebar FIRST (so the
--              page reads "cafedash_db" in the breadcrumb), then Import this file.
--              Importing from the server landing page (no database selected) will
--              be refused by the guard below.
--
-- WHAT THE GUARD DOES
--   Section 0 checks, inside a stored procedure, that:
--     a) a database is actually selected (DATABASE() IS NOT NULL), and
--     b) that database is really a CafeDash schema — by requiring ALL SIX of
--          Payment, Order_Tracking, Order_Tracking_Item, Order_Status_Log,
--          Restaurant, User
--        to exist in it, and requiring ZERO of a short list of tables that
--        belong to other, unrelated applications.
--   If either check fails it raises SQLSTATE '45000' and STOPS. Nothing above the
--   guard touches data, so an aborted run leaves the server exactly as it was.
--   Verified on this build (MariaDB 10.4.32): SIGNAL inside a procedure aborts the
--   script and the following statements do not execute.
--
--   WHY SIX TABLES AND NOT ONE.
--   A check for `Payment` alone was too weak. "Payment" is one of the most common
--   table names in existence — a billing schema, a shop, an invoicing tool or a
--   student project will very plausibly have one. A single-table probe would then
--   happily accept a completely unrelated database and start ALTERing it. Requiring
--   six specific tables, in one specific combination, makes a false accept far less
--   likely: the chance of an unrelated schema containing Payment AND Order_Tracking
--   AND Order_Tracking_Item AND Order_Status_Log AND Restaurant AND User is remote.
--   See "LIMITATIONS OF THIS CHECK" at the end of this header — it is a strong
--   heuristic, NOT a proof of identity.
--
--   Note: with NO database selected, the CREATE PROCEDURE itself fails first with
--   "ERROR 1046 (3D000) No database selected" — which is still a hard stop before
--   any change. The explicit 45000 guard covers the sneakier case: a database IS
--   selected, but it is the wrong one.
--
-- WHAT THIS DOES
--   Adds the storage needed for a "collect at the counter" order type, without
--   touching a single Delivery row:
--
--     1. Payment.Order_type        'Delivery' (default) or 'Pickup'. Written once.
--     2. Five Order_Tracking cols  the pickup code HASH, its timestamps, and the
--                                  failed-attempt / lockout counters.
--     3. Three ENUM widenings      'Ready for Collection' and 'Collected' added to
--                                  parent status, child status and the audit log.
--     4. Two indexes               hash lookup while holding the status filter,
--                                  and the manager "waiting too long" list.
--
-- WHAT THIS DOES NOT DO
--   * No table is dropped, recreated or truncated.
--   * No existing row is deleted or modified. Every existing Payment keeps
--     Order_type = 'Delivery' via the column default; every existing tracking row
--     keeps its current Order_status.
--   * Existing ENUM values keep their exact spelling and their exact position in
--     every ENUM, so stored numbers do not change meaning. New values are APPENDED.
--
-- THE PICKUP CODE IS NEVER STORED IN PLAINTEXT
--   Order_Tracking.Collection_hash holds HMAC-SHA256(code, PICKUP_CODE_KEY) — 64 hex
--   characters. The plaintext code exists only in the customer's browser session at
--   the moment it is issued (see config/pickup.php and tracking/collection.php).
--   A database dump therefore yields no usable pickup code.
--
--   Collection_hash is NULL for every order that is not awaiting collection, and is
--   set back to NULL the moment the order is collected. "Non-NULL" means exactly
--   "this order is Ready for Collection and has an unspent code".
--
-- LIMITATIONS OF THIS CHECK — READ BEFORE TRUSTING IT
--   The guard is a strong heuristic, NOT proof of identity. It cannot know the name
--   of the database you intended. Specifically it does NOT protect against:
--
--   1. TWO CafeDash SCHEMAS ON ONE SERVER. If cafedash_test and cafedash_prod both
--      exist, both pass every check. Selecting the wrong one is still possible, and
--      the guard will not stop it. It validates "this looks like CafeDash", not
--      "this is the CafeDash you meant".
--   2. A CLONE / RESTORED COPY. A dev copy restored from production is
--      indistinguishable from production by structure alone. Row counts and data
--      are not inspected, by design — inspecting them would make the guard depend on
--      mutable state.
--   3. A SCHEMA THAT WAS RENAMED. Renaming a database does not change its tables, so
--      the check cannot detect that "cafedash_db" is now something else.
--   4. CASE SENSITIVITY. Table names are compared exactly as stored in
--      information_schema. On Linux (lower_case_table_names=0) a schema created with
--      `payment` instead of `Payment` would be seen as missing. That direction fails
--      SAFE (it aborts), so it cannot cause a wrong-database write — but it could
--      block a legitimate run on a case-sensitive server.
--   5. `VIEWS`. information_schema.TABLES lists views as well as base tables. A
--      schema containing six VIEWS with those names would pass. Extremely contrived,
--      but worth stating: the check does not verify TABLE_TYPE='BASE TABLE'.
--   6. PRIVILEGE. A user who cannot see information_schema rows for a schema sees
--      zero tables and is refused. Fails safe, but may confuse a restricted account.
--
--   What it DOES reliably prevent: pointing this script at an unrelated application's
--   database (a shop, a billing system, a WordPress site, another module) and
--   ALTERing its tables. That was the actual failure mode this guard exists for.
--   The real protection remains operator care plus a verified backup.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. ENVIRONMENT GUARD — refuse to run against "no database" or "wrong database".
--
--    This replaces the old hard-coded `USE cafedash_db;`. That statement looked
--    convenient but was actively dangerous: it SILENTLY OVERRODE whatever database
--    the operator had selected, including a scratch database passed on the command
--    line. A test run meant for a throwaway schema would quietly ALTER the real one.
--    Removing it means the target is always an explicit, visible choice.
--
--    The checks, in order:
--      1. DATABASE() IS NULL  -> nothing is selected. Stop.
--      2. Fewer than all six CafeDash core tables present -> wrong database. Stop.
--      3. Any table belonging to an unrelated application present -> Stop.
--         (Defence in depth for the case where someone has replicated CafeDash's
--          tables into a schema that is used for something else as well.)
--
--    Both raise SQLSTATE '45000'. MariaDB 10.4 has no top-level RAISE, so the check
--    is wrapped in a throwaway procedure; verified to abort the script and skip all
--    following statements on this exact build (10.4.32).
--
--    The error message NAMES the missing tables. That is deliberate: an operator who
--    has selected the wrong schema should be told which one is missing, not just
--    "aborted". It also makes a failed run self-diagnosing without a second query.
--
--    Side effect, accepted and documented: if the guard fires, the DROP PROCEDURE
--    after CALL never runs, so cafedash_v9_migration_guard lingers. It is inert (the
--    application never calls it) and the next run's DROP PROCEDURE IF EXISTS clears
--    it. Remove by hand at any time with:
--        DROP PROCEDURE IF EXISTS cafedash_v9_migration_guard;
-- ---------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS cafedash_v9_migration_guard;

DELIMITER //
CREATE PROCEDURE cafedash_v9_migration_guard()
BEGIN
	DECLARE v_found   INT DEFAULT 0;
	DECLARE v_missing VARCHAR(255) DEFAULT '';

	IF DATABASE() IS NULL THEN
		SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT =
			'CafeDash v9 ABORTED: no database selected. Do not edit this file - select the target instead. Re-run with:  mysql -uroot cafedash_db < SQL/migration_v9_pickup.sql';
	END IF;

	-- How many of the SIX required CafeDash tables exist in the selected schema.
	SELECT COUNT(*) INTO v_found
	  FROM information_schema.TABLES
	 WHERE TABLE_SCHEMA = DATABASE()
	   AND TABLE_NAME IN ('Payment','Order_Tracking','Order_Tracking_Item',
	                      'Order_Status_Log','Restaurant','User');

	IF v_found < 6 THEN
		-- Build a readable list of exactly which ones are absent.
		SELECT GROUP_CONCAT(t.name ORDER BY t.name SEPARATOR ', ') INTO v_missing
		  FROM (
		        SELECT 'Payment' AS name
		  UNION SELECT 'Order_Tracking'
		  UNION SELECT 'Order_Tracking_Item'
		  UNION SELECT 'Order_Status_Log'
		  UNION SELECT 'Restaurant'
		  UNION SELECT 'User'
		       ) t
		 WHERE t.name NOT IN (
		        SELECT TABLE_NAME FROM information_schema.TABLES
		         WHERE TABLE_SCHEMA = DATABASE()
		       );

		SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_missing;
	END IF;

	-- Defence in depth: refuse a schema that also carries another app's tables.
	IF EXISTS (
		SELECT 1 FROM information_schema.TABLES
		 WHERE TABLE_SCHEMA = DATABASE()
		   AND TABLE_NAME IN ('wp_options','wp_users','users','orders','products',
		                      'customers','invoices','transactions')
	) THEN
		SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT =
			'CafeDash v9 ABORTED: the selected database contains tables from an unrelated application, so it is not a dedicated CafeDash schema. Nothing has been changed.';
	END IF;
END //
DELIMITER ;

CALL cafedash_v9_migration_guard();
DROP PROCEDURE cafedash_v9_migration_guard;

-- ---------------------------------------------------------------------------
-- 1. ORDER TYPE
--
--    Placed AFTER Restaurant_ID so the two order-identity columns sit together.
--    NOT NULL DEFAULT 'Delivery' is what makes this migration safe for existing
--    rows: every historical payment is a delivery, which is the truth.
--
--    Written exactly once by record_paid_order() at payment time and never updated.
--    Every read path defaults to 'Delivery' when the column is missing, so older
--    code that predates this migration keeps behaving identically.
-- ---------------------------------------------------------------------------
ALTER TABLE Payment
	ADD COLUMN IF NOT EXISTS Order_type ENUM('Delivery', 'Pickup') NOT NULL DEFAULT 'Delivery'
		AFTER Restaurant_ID;

-- ---------------------------------------------------------------------------
-- 2. PICKUP LIFECYCLE COLUMNS on the parent tracking row
--
--    Collection_hash   CHAR(64)  HMAC-SHA256 hex. NULL unless awaiting collection.
--                                CHAR (not VARCHAR) because the length is fixed and
--                                the UNIQUE-ish lookup is an index probe.
--    Ready_at          DATETIME  When the code was issued. Write-once. Survives
--                                Collected so the manager list can still show it.
--    Ready_notified_at DATETIME  When the customer was told. Guards against a
--                                double notification when two demo ticks race.
--    Code_attempts     SMALLINT  Failed verifications for THIS order only.
--                                (Cross-session by design — §4 of the design doc.)
--    Code_locked_until DATETIME  Lazily-evaluated lockout expiry. No sweeper job:
--                                a past timestamp simply means "not locked".
--
--    All five are placed after Tracking_PIN so the pickup-related columns are
--    grouped and the delivery columns above them are untouched.
--
--    NOTE: there is deliberately no Collection_code column. The name documents the
--    intent: this column holds a hash, and must never be treated as the code.
-- ---------------------------------------------------------------------------
ALTER TABLE Order_Tracking
	ADD COLUMN IF NOT EXISTS Collection_hash   CHAR(64) NULL DEFAULT NULL AFTER Tracking_PIN,
	ADD COLUMN IF NOT EXISTS Ready_at          DATETIME NULL DEFAULT NULL AFTER Status_changed_at,
	ADD COLUMN IF NOT EXISTS Ready_notified_at DATETIME NULL DEFAULT NULL AFTER Ready_at,
	ADD COLUMN IF NOT EXISTS Code_attempts     SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER Ready_notified_at,
	ADD COLUMN IF NOT EXISTS Code_locked_until DATETIME NULL DEFAULT NULL AFTER Code_attempts;

-- ---------------------------------------------------------------------------
-- 3. ENUM WIDENING
--
--    'Ready for Collection' is the PICKUP analogue of 'Ready for Pickup'. They are
--    different states and are never interchangeable:
--      Ready for Pickup      = the kitchen is done; a courier may now be assigned.
--      Ready for Collection  = the kitchen is done; the CUSTOMER comes to the counter.
--    Only a pickup order can reach Ready for Collection, and a pickup order can
--    never reach Ready for Pickup / Assigned / Out for Delivery / Delivered.
--
--    'Collected' is terminal. It is the pickup analogue of 'Delivered'.
--
--    The existing values are repeated in their original order, with the new values
--    appended. Appending (rather than inserting) keeps every stored value's numeric
--    index stable, so existing rows cannot be silently reinterpreted on read.
-- ---------------------------------------------------------------------------
ALTER TABLE Order_Tracking MODIFY Order_status ENUM(
	'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Assigned', 'Out for Delivery',
	'Delivered', 'Cancelled', 'Ready for Collection', 'Collected'
) NOT NULL DEFAULT 'Pending';

ALTER TABLE Order_Tracking_Item MODIFY Item_status ENUM(
	'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Completed',
	'Ready for Collection', 'Collected'
) NOT NULL DEFAULT 'Pending';

--    The audit log must accept the two new values, or every pickup transition would
--    fail on insert. 'Completed' stays where it is.
ALTER TABLE Order_Status_Log MODIFY Order_status ENUM(
	'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Assigned', 'Out for Delivery',
	'Delivered', 'Cancelled', 'Completed', 'Ready for Collection', 'Collected'
) NOT NULL;

-- ---------------------------------------------------------------------------
-- 4. INDEXES
--
--    a) idx_tracking_collection — the mint and the verification both filter on the
--       status FIRST and then match the hash. Leading with Order_status means the
--       index is only ever consulted for the small set of orders actually awaiting
--       collection, not for the whole history.
--    b) idx_tracking_ready_at  — the manager "ready for more than N hours" list
--       (PICKUP_STALE_HOURS). Same leading-column reasoning.
--
--    Both are plain (non-unique) indexes: hash uniqueness is enforced by the
--    application's collision check at mint time, not by the DB, because a partial
--    unique index ("unique only where not null") is not available in MariaDB 10.4.
-- ---------------------------------------------------------------------------
ALTER TABLE Order_Tracking
	ADD INDEX IF NOT EXISTS idx_tracking_collection (Order_status, Collection_hash);
ALTER TABLE Order_Tracking
	ADD INDEX IF NOT EXISTS idx_tracking_ready_at (Order_status, Ready_at);

-- ============================================================================
-- After running this:
--   1. Create config/pickup.php from config/pickup.sample.php and generate a key.
--   2. Phase 1 is complete. Do NOT start Phase 2 (checkout) until approved.
-- ============================================================================
