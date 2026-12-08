<?php
/**
 * Export the local cafedash_db for a Linux web host (e.g. InfinityFree), ready to import in phpMyAdmin.
 *
 *     C:\xampp\php\php.exe tools\export_for_hosting.php
 *
 * Why not phpMyAdmin's own export: XAMPP on Windows stores every table name in lowercase
 * (lower_case_table_names = 1), but the code queries `Payment`, `Order_Tracking`, …
 * Linux MySQL treats those as different tables, so a plain export breaks the site.
 * This script writes the same tables and rows, with each name spelt the way the code uses it.
 *
 * Output: backups/cafedash_hosting.sql (gitignored: it contains user emails and password hashes).
 * The file has no CREATE DATABASE / USE line, so select your host's database first, then Import.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
	http_response_code(404);
	exit;
}

require __DIR__ . '/../app/db_config.php';

/** Table names exactly as the code writes them. */
const TABLE_NAMES = [
	'Admin', 'Chat_Message', 'Chat_Thread', 'contact_us', 'Delivery_Location', 'Driver', 'Food',
	'Order_Status_Log', 'Order_Tracking', 'Order_Tracking_Item', 'password_resets', 'Payment',
	'Payment_Item', 'Promotion', 'Promotion_Redemption', 'Restaurant', 'Restaurant_Application',
	'Review', 'Staff', 'User', 'User_Address', 'User_Voucher',
];

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$db = cafe_mysqli();

$proper = [];
foreach (TABLE_NAMES as $n) {
	$proper[strtolower($n)] = $n;
}
$name = static function (string $t) use ($proper): string {
	return $proper[strtolower($t)] ?? $t;
};

$tables = [];
foreach ($db->query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'")->fetch_all() as $row) {
	$tables[] = $row[0];
}

$outDir = __DIR__ . '/../backups';
if (!is_dir($outDir)) {
	mkdir($outDir, 0777, true);
}
$outFile = $outDir . '/cafedash_hosting.sql';
$out = fopen($outFile, 'wb');

fwrite($out, "-- CafeDash database export for web hosting, " . date('Y-m-d H:i') . "\n");
fwrite($out, "-- Made by tools/export_for_hosting.php. Select your database in phpMyAdmin, then Import this file.\n\n");
fwrite($out, "SET NAMES utf8mb4;\nSET time_zone = '+08:00';\nSET FOREIGN_KEY_CHECKS = 0;\nSET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';\n\n");

$unknown = [];
$rowsTotal = 0;
foreach ($tables as $t) {
	$target = $name($t);
	if ($target === $t && !isset($proper[strtolower($t)])) {
		$unknown[] = $t;
	}

	$create = $db->query('SHOW CREATE TABLE `' . $t . '`')->fetch_row()[1];
	$create = preg_replace('/^CREATE TABLE `[^`]+`/', 'CREATE TABLE `' . $target . '`', $create);
	$create = preg_replace_callback('/REFERENCES `([^`]+)`/', static fn ($m) => 'REFERENCES `' . $name($m[1]) . '`', $create);

	fwrite($out, "-- --------------------------------------------------------\n-- Table `$target`\n");
	fwrite($out, "DROP TABLE IF EXISTS `$target`;\n$create;\n\n");

	$res = $db->query('SELECT * FROM `' . $t . '`', MYSQLI_USE_RESULT);
	$batch = [];
	$cols = null;
	$flush = static function () use (&$batch, &$cols, $out, $target): void {
		if ($batch) {
			fwrite($out, "INSERT INTO `$target` ($cols) VALUES\n" . implode(",\n", $batch) . ";\n");
			$batch = [];
		}
	};
	while ($row = $res->fetch_assoc()) {
		if ($cols === null) {
			$cols = '`' . implode('`, `', array_keys($row)) . '`';
		}
		$vals = [];
		foreach ($row as $v) {
			$vals[] = $v === null ? 'NULL' : "'" . $db->real_escape_string((string) $v) . "'";
		}
		$batch[] = '(' . implode(', ', $vals) . ')';
		$rowsTotal++;
		if (count($batch) >= 200) {
			$flush();
		}
	}
	$res->free();
	$flush();
	fwrite($out, "\n");
}

fwrite($out, "SET FOREIGN_KEY_CHECKS = 1;\n");
fclose($out);

printf("Wrote %s\n%d tables, %d rows, %.1f KB\n", realpath($outFile), count($tables), $rowsTotal, filesize($outFile) / 1024);
if ($unknown) {
	echo "Note: these tables are not in TABLE_NAMES, so they keep their lowercase name: " . implode(', ', $unknown) . "\n";
}
