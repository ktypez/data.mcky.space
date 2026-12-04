-- Baseline of the production D1 schema (ezzylist-db) after legacy
-- migrations 0000–0005 in old/drizzle/migrations. Every statement is
-- IF NOT EXISTS, so applying it to production is a no-op; it exists so a
-- fresh local D1 (`npm run db:local`) matches production exactly.

CREATE TABLE IF NOT EXISTS `clients` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `shop_name` text NOT NULL,
  `address` text NOT NULL,
  `lat` real,
  `lng` real,
  `images` text DEFAULT '[]' NOT NULL,
  `badge` text,
  `notes` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `branch` text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS `clients_updated_at_idx` ON `clients` (`updated_at`);

CREATE TABLE IF NOT EXISTS `settings` (
  `key` text PRIMARY KEY NOT NULL,
  `value` text NOT NULL
);

CREATE TABLE IF NOT EXISTS `audit_log` (
  `id` text PRIMARY KEY NOT NULL,
  `actor` text,
  `action` text NOT NULL,
  `target` text,
  `payload` text,
  `ip` text,
  `created_at` integer NOT NULL
);
CREATE INDEX IF NOT EXISTS `audit_log_created_at_idx` ON `audit_log` (`created_at`);
CREATE INDEX IF NOT EXISTS `audit_log_action_idx` ON `audit_log` (`action`);
CREATE INDEX IF NOT EXISTS `audit_log_target_idx` ON `audit_log` (`target`);
