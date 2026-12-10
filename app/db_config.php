<?php
/**
 * Database login, shared by every page (new UI and old UI).
 * Local XAMPP uses the defaults below. On a web host, copy config/db.sample.php
 * to config/db.php and fill in the host's MySQL details (config/db.php is gitignored).
 * config/db.php is ignored when the site is opened as localhost / 127.0.0.1.
 */
if (!function_exists('cafe_db_config')) {
	function cafe_db_config(): array
	{
		static $cfg = null;
		if ($cfg === null) {
			$cfg = ['host' => 'localhost', 'user' => 'root', 'pass' => '', 'name' => 'cafedash_db', 'port' => 3306];
			// config/db.php is for the web host only: on this PC (localhost / 127.0.0.1) the site always
			// uses local XAMPP, so a db.php copied here for uploading never breaks local testing.
			$host = strtolower(explode(':', (string) ($_SERVER['HTTP_HOST'] ?? ''))[0]);
			// XAMPP on the team's Windows PCs is always local (opened as localhost, a LAN IP or a PC name);
			// web hosts such as InfinityFree run Linux. CLI tools (export) run on this PC too.
			$local = PHP_SAPI === 'cli' || PHP_OS_FAMILY === 'Windows'
				|| in_array($host, ['localhost', '127.0.0.1', '[::1]'], true) || str_ends_with($host, '.localhost');
			$file = __DIR__ . '/../config/db.php';
			if (!$local && is_file($file)) {
				$cfg = array_merge($cfg, (array) require $file);
			}
		}
		return $cfg;
	}

	/** mysqli connection for the old pages (new pages use db() from app/bootstrap.php). */
	function cafe_mysqli(): mysqli
	{
		$c = cafe_db_config();
		$conn = new mysqli($c['host'], $c['user'], $c['pass'], $c['name'], (int) $c['port']);
		$conn->set_charset('utf8mb4');
		return $conn;
	}

	/** PDO connection for the old login / register pages. */
	function cafe_pdo(): PDO
	{
		$c = cafe_db_config();
		return new PDO(
			'mysql:host=' . $c['host'] . ';port=' . (int) $c['port'] . ';dbname=' . $c['name'] . ';charset=utf8mb4',
			$c['user'],
			$c['pass'],
			[PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
		);
	}
}
