-- =============================================================================
-- CafeDash v10 migration — Bill & Order History admin tools + menu availability.
-- Additive only, safe to re-run (MariaDB ADD COLUMN IF NOT EXISTS).
--
--   Payment.Billing_note        admin note on a bill (e.g. "customer asked for company name")
--   Payment.Receipt_reissued_at last time an admin re-issued the receipt
--   Payment.Archived_at / _by   soft delete: archived bills are hidden from lists but never removed
--   Food.Is_available           1 = In stock, 0 = Sold out (customers cannot add sold-out items)
-- =============================================================================
ALTER TABLE Payment
	ADD COLUMN IF NOT EXISTS Billing_note VARCHAR(255) NULL AFTER Refunded_at,
	ADD COLUMN IF NOT EXISTS Receipt_reissued_at DATETIME NULL AFTER Billing_note,
	ADD COLUMN IF NOT EXISTS Archived_at DATETIME NULL AFTER Receipt_reissued_at,
	ADD COLUMN IF NOT EXISTS Archived_by INT NULL AFTER Archived_at;

ALTER TABLE Food
	ADD COLUMN IF NOT EXISTS Is_available TINYINT(1) NOT NULL DEFAULT 1 AFTER amount;
