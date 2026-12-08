-- =============================================================================
-- CafeDash v9 migration — remove the unused legacy Driver table.
-- Run after migration_v2.sql (v2 copies any old Driver rows into Staff as Couriers).
-- Drivers now live in Staff (Role = 'Courier'); no page, API or foreign key uses Driver.
-- Safe to re-run.
-- The legacy Admin table is still kept: the old admin pages (admin/base.php) log in with it.
-- =============================================================================
DROP TABLE IF EXISTS Driver;
