<?php
/**
 * Hosting check — upload to htdocs/ next to index.php, open https://<your-site>/hosting_check.php,
 * read the result, then DELETE this file from the host (it shows server details).
 */
ini_set('display_errors', '1');
error_reporting(E_ALL);
header('Content-Type: text/plain; charset=utf-8');

$root = __DIR__;
echo "PHP version: " . PHP_VERSION . "\n";
foreach (['app/bootstrap.php', 'app/db_config.php', 'config/db.php', 'config/stripe.php', 'config/mail.config.php', 'vendor/autoload.php'] as $f) {
	echo str_pad($f, 26) . (is_file("$root/$f") ? 'found' : 'MISSING') . "\n";
}
foreach (['mysqli', 'mbstring', 'curl', 'openssl'] as $ext) {
	echo str_pad("ext $ext", 26) . (extension_loaded($ext) ? 'ok' : 'MISSING') . "\n";
}

echo "\n--- database ---\n";
if (!is_file("$root/config/db.php")) {
	exit("config/db.php is missing: create it with the MySQL details from the InfinityFree control panel.\n");
}
$c = require "$root/config/db.php";
echo "host: {$c['host']}\nuser: {$c['user']}\ndb:   {$c['name']}\n";
if (strpos((string) $c['user'], '12345678') !== false) {
	echo "!! These are the SAMPLE values. Replace them with your real ones from the control panel (MySQL Databases).\n";
}
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
try {
	$db = new mysqli($c['host'], $c['user'], $c['pass'], $c['name'], (int) ($c['port'] ?? 3306));
	echo "Connected OK.\n";
	$n = $db->query("SHOW TABLES")->num_rows;
	echo "Tables in database: $n" . ($n === 0 ? "  !! empty: import cafedash_db.sql in phpMyAdmin\n" : "\n");
	foreach (['Restaurant', 'User', 'Food', 'Payment'] as $t) {
		try { $db->query("SELECT 1 FROM `$t` LIMIT 1"); echo str_pad("table $t", 26) . "ok\n"; }
		catch (Throwable $e) { echo str_pad("table $t", 26) . "MISSING (" . $e->getMessage() . ")\n"; }
	}
} catch (Throwable $e) {
	echo "Connection FAILED: " . $e->getMessage() . "\n";
}

echo "\n--- home page ---\n";
try {
	ob_start();
	require "$root/index.php";
	ob_end_clean();
	echo "index.php ran without a fatal error.\n";
} catch (Throwable $e) {
	ob_end_clean();
	echo get_class($e) . ': ' . $e->getMessage() . "\n  in " . str_replace($root, '', $e->getFile()) . ':' . $e->getLine() . "\n";
}
