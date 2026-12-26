-- Payment status is no longer part of the product. The column is ignored by
-- the app (never selected or written); drop it so new local D1 starts clean.
ALTER TABLE `clients` DROP COLUMN `badge`;
