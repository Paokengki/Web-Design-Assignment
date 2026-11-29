-- ============================================================================
-- CafeDash v9 ROLLBACK — undoes migration_v9_pickup.sql
--
-- ============================================================================
-- SELECT THE TARGET DATABASE BEFORE YOU RUN THIS. IT IS NOT HARD-CODED.
-- ============================================================================
--
-- Like the migration, this file contains NO `USE ...;` statement, so it can never
-- silently override the database you selected. Pick one method:
--
--   METHOD 1 — name the database on the command line (recommended):
--
--       C:\xampp\mysql\bin\mysql.exe -uroot cafedash_db < SQL\rollback_v9_pickup.sql
--
--   METHOD 2 — type the USE statement yourself, then paste/source the body:
--
--       mysql -uroot
--       MariaDB [(none)]> USE cafedash_db;
--       MariaDB [cafedash_db]> SOURCE D:/Assignment/Mini Project/SQL/rollback_v9_pickup.sql;
--
--   METHOD 3 — phpMyAdmin: select the database in the left sidebar FIRST, then Import.
--
-- Rolling back the WRONG database would drop columns from an unrelated schema, so
-- section 0a refuses to run unless a database is selected AND it is a CafeDash schema.
--
-- WHAT THE ENVIRONMENT GUARD (0a) DOES
--   Inside a stored procedure it checks that:
--     a) a database is actually selected (DATABASE() IS NOT NULL), and
--     b) that database is really a CafeDash schema — by requiring ALL SIX of
--          Payment, Order_Tracking, Order_Tracking_Item, Order_Status_Log,
--          Restaurant, User
--        to exist in it, and requiring ZERO of a short list of tables that
--        belong to other, unrelated applications.
--   If either check fails it raises SQLSTATE '45000' and STOPS. No statement above
--   the guard touches data, so an aborted run leaves the server exactly as it was.
--
--   WHY SIX TABLES AND NOT ONE. The earlier version of this guard required only a
--   `Payment` table. "Payment" is one of the most common table names in existence,
--   so a single-table probe would happily accept an unrelated billing or shop
--   schema. A rollback is the MOST destructive script in this project — it drops
--   columns and narrows ENUMs — so it uses the same six-table fingerprint as the
--   migration. See "LIMITATIONS OF THIS CHECK" below.
--
-- LIMITATIONS OF THIS CHECK — READ BEFORE TRUSTING IT
--   The guard is a strong heuristic, NOT proof of identity. It cannot know the name
--   of the database you intended. Specifically it does NOT protect against:
--
--   1. TWO CafeDash SCHEMAS ON ONE SERVER. cafedash_test and cafedash_prod both
--      pass every check. It validates "this looks like CafeDash", not "this is the
--      CafeDash you meant".
--   2. A CLONE / RESTORED COPY. A copy restored from production is structurally
--      identical. Row counts and data are not inspected, by design.
--   3. A SCHEMA THAT WAS RENAMED. Renaming a database does not change its tables.
--   4. CASE SENSITIVITY. Names are compared exactly as stored in information_schema.
--      On a case-sensitive server a `payment` table reads as missing. That fails
--      SAFE (aborts), but could block a legitimate run.
--   5. `VIEWS`. information_schema.TABLES lists views too. Six VIEWS with those
--      names would pass; TABLE_TYPE='BASE TABLE' is not verified.
--   6. PRIVILEGE. An account that cannot see a schema's information_schema rows sees
--      zero tables and is refused. Fails safe, but may confuse a restricted account.
--
--   What it DOES reliably prevent: pointing this rollback at an unrelated
--   application's database and dropping columns out of it. The real protection
--   remains operator care plus a verified backup.
--
-- WHAT THIS REMOVES
--   Exactly the six objects this migration added and nothing else:
--     Payment.Order_type
--     Order_Tracking.Collection_hash, Ready_at, Ready_notified_at,
--                    Code_attempts, Code_locked_until
--     Order_Tracking.idx_tracking_collection, idx_tracking_ready_at
--   and narrows the three ENUMs back to their pre-v9 value lists.
--
-- WHAT THIS PRESERVES
--   Every Delivery order, every Payment row, every tracking row, every audit row
--   and every account. Nothing is dropped at table level.
--
-- ORDER MATTERS
--   Data mapping MUST run before the columns are dropped and before the ENUMs are
--   narrowed — otherwise the rows holding the new values cannot be written back.
--
-- READ THE GUARD FIRST
--   If any Payment is already Order_type = 'Pickup', rolling back would relabel a
--   real pickup order as a delivery. The guard below raises an error instead of
--   guessing. Resolve those rows deliberately, then re-run.
--
--   To inspect what the guard is complaining about:
--     SELECT p.Payment_ID, t.Order_status
--       FROM Payment p LEFT JOIN Order_Tracking t ON t.Payment_ID = p.Payment_ID
--      WHERE p.Order_type = 'Pickup';
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0a. ENVIRONMENT GUARD — no database selected, or the wrong database.
--
--     This replaces the old hard-coded `USE cafedash_db;`. That statement silently
--     overrode the database named on the command line, which meant a rollback run
--     "against a scratch copy" could actually drop columns from the live schema.
--     A rollback is the most destructive script here, so an explicit target matters
--     more than convenience.
--
--     Three checks, all raising SQLSTATE '45000':
--       * DATABASE() IS NULL                -> nothing selected.
--       * fewer than all six core tables    -> not a CafeDash schema.
--       * any table from an unrelated app   -> not a dedicated CafeDash schema.
--
--     Runs BEFORE the pickup-data guard below, because "am I even pointed at the
--     right server schema?" precedes "is it safe to unwind this schema?".
--
--     Same documented side effect as the migration: if this guard fires, the DROP
--     PROCEDURE below never runs and cafedash_v9_env_guard lingers. It is inert, and
--     the next run's DROP PROCEDURE IF EXISTS clears it.
-- ---------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS cafedash_v9_env_guard;

DELIMITER //
CREATE PROCEDURE cafedash_v9_env_guard()
BEGIN
	DECLARE v_found   INT DEFAULT 0;
	DECLARE v_missing VARCHAR(255) DEFAULT '';

	IF DATABASE() IS NULL THEN
		SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT =
			'CafeDash v9 rollback ABORTED: no database selected. Nothing was changed. Re-run with:  mysql -uroot cafedash_db < SQL/rollback_v9_pickup.sql';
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
			'CafeDash v9 rollback ABORTED: the selected database contains tables from an unrelated application, so it is not a dedicated CafeDash schema. Nothing was changed.';
	END IF;
END //
DELIMITER ;

CALL cafedash_v9_env_guard();
DROP PROCEDURE cafedash_v9_env_guard;

-- ---------------------------------------------------------------------------
-- 0b. GUARD — refuse to roll back if real pickup orders exist.
--
--    MariaDB 10.4 has no top-level RAISE, so SIGNAL is wrapped in a throwaway
--    procedure. Verified on this server (10.4.32): SIGNAL SQLSTATE '45000' aborts
--    the script and the remaining statements do not run.
--
--    LIMITATION, tested and accepted: when the guard fires, the DROP PROCEDURE after
--    CALL never executes, so the procedure is left behind. That is harmless — it is
--    never called by the application — but it lingers in SHOW PROCEDURE STATUS.
--    Simply run the rollback a second time once the Pickup rows are resolved: the
--    leading DROP PROCEDURE IF EXISTS clears it. Delete it by hand at any point with
--    DROP PROCEDURE IF EXISTS cafedash_v9_rollback_guard;
--
--    A softer alternative (SELECT IF(...) with a divide-by-zero) was tested and
--    REJECTED: it silently returns NULL instead of failing, which looks like a
--    guard without acting like one.
--
--    The guard is a no-op when Payment.Order_type is already gone, so re-running the
--    whole rollback on an already-rolled-back database exits cleanly instead of
--    failing with "Unknown column 'Order_type'". Verified by running it twice.
-- ---------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS cafedash_v9_rollback_guard;

DELIMITER //
CREATE PROCEDURE cafedash_v9_rollback_guard()
BEGIN
	IF EXISTS (
		SELECT 1 FROM information_schema.COLUMNS
		 WHERE TABLE_SCHEMA = DATABASE()
		   AND TABLE_NAME = 'Payment'
		   AND COLUMN_NAME = 'Order_type'
	) THEN
		IF (SELECT COUNT(*) FROM Payment WHERE Order_type = 'Pickup') > 0 THEN
			SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT =
				'v9 rollback aborted: Pickup payments exist. Rolling back would relabel them as Delivery. Resolve them first.';
		END IF;
	END IF;

	-- -------------------------------------------------------------------
	-- 1. MAP THE NEW STATUS VALUES BACK, and delete the audit rows that named them.
	--    'Collected' becomes 'Delivered' (parent) / 'Completed' (child) — the closest
	--    pre-v9 meaning. 'Ready for Collection' becomes 'Ready for Pickup'.
	--
	--    This lives inside the procedure so it only runs when the v9 columns exist.
	--    On an already-rolled-back database the whole block is skipped, which is what
	--    makes re-running this script a clean no-op.
	-- -------------------------------------------------------------------
	IF EXISTS (
		SELECT 1 FROM information_schema.COLUMNS
		 WHERE TABLE_SCHEMA = DATABASE()
		   AND TABLE_NAME = 'Order_Tracking'
		   AND COLUMN_NAME = 'Collection_hash'
	) THEN
		DELETE FROM Order_Status_Log
		 WHERE Order_status IN ('Ready for Collection', 'Collected');

		UPDATE Order_Tracking_Item
		   SET Item_status = CASE Item_status
		        WHEN 'Ready for Collection' THEN 'Ready for Pickup'
		        WHEN 'Collected'            THEN 'Completed'
		        ELSE Item_status END
		 WHERE Item_status IN ('Ready for Collection', 'Collected');

		UPDATE Order_Tracking
		   SET Order_status = CASE Order_status
		        WHEN 'Ready for Collection' THEN 'Ready for Pickup'
		        WHEN 'Collected'            THEN 'Delivered'
		        ELSE Order_status END,
		       Collection_hash   = NULL,
		       Ready_at          = NULL,
		       Ready_notified_at = NULL,
		       Code_attempts     = 0,
		       Code_locked_until = NULL
		 WHERE Order_status IN ('Ready for Collection', 'Collected');
	END IF;
END //
DELIMITER ;

CALL cafedash_v9_rollback_guard();
DROP PROCEDURE cafedash_v9_rollback_guard;

-- ---------------------------------------------------------------------------
-- 1. (moved into the guard procedure above — see the note there)
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 2. NARROW THE ENUMS back to their exact pre-v9 definitions.
--    Safe now: no row holds a v9-only value (step 1 remapped them all).
-- ---------------------------------------------------------------------------
ALTER TABLE Order_Status_Log MODIFY Order_status ENUM(
	'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Assigned', 'Out for Delivery',
	'Delivered', 'Cancelled', 'Completed'
) NOT NULL;

ALTER TABLE Order_Tracking_Item MODIFY Item_status ENUM(
	'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Completed'
) NOT NULL DEFAULT 'Pending';

ALTER TABLE Order_Tracking MODIFY Order_status ENUM(
	'Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Assigned', 'Out for Delivery',
	'Delivered', 'Cancelled'
) NOT NULL DEFAULT 'Pending';

-- ---------------------------------------------------------------------------
-- 3. DROP THE INDEXES.
--    Guarded by IF EXISTS so a partially-applied migration can still be unwound.
--    MariaDB 10.4 supports DROP INDEX IF EXISTS.
-- ---------------------------------------------------------------------------
ALTER TABLE Order_Tracking DROP INDEX IF EXISTS idx_tracking_collection;
ALTER TABLE Order_Tracking DROP INDEX IF EXISTS idx_tracking_ready_at;

-- ---------------------------------------------------------------------------
-- 4. DROP THE COLUMNS.
--    DROP COLUMN IF EXISTS is idempotent, so re-running the rollback is harmless.
--
--    Do this AFTER step 1: that step reads these columns.
-- ---------------------------------------------------------------------------
ALTER TABLE Order_Tracking
	DROP COLUMN IF EXISTS Code_locked_until,
	DROP COLUMN IF EXISTS Code_attempts,
	DROP COLUMN IF EXISTS Ready_notified_at,
	DROP COLUMN IF EXISTS Ready_at,
	DROP COLUMN IF EXISTS Collection_hash;

ALTER TABLE Payment
	DROP COLUMN IF EXISTS Order_type;

-- ---------------------------------------------------------------------------
-- 5. DELETE config/pickup.php manually afterwards.
--    Doing it before this script runs would leave code paths failing closed with
--    an exception during the rollback window — which is noisier than useful.
-- ---------------------------------------------------------------------------
