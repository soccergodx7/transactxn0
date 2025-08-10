<?php
// Auto-loaded by index.php. The installer will generate config/app.php with your environment
if (!file_exists(__DIR__ . '/app.php')) {
  http_response_code(503);
  echo 'Application not installed. Visit /aibank-php-version/install/install.php to configure your database.';
  exit;
}
require __DIR__ . '/app.php';

// Sensible defaults
if (!defined('APP_NAME')) define('APP_NAME', 'AI Bank');
if (!defined('APP_ENV')) define('APP_ENV', 'production');
if (!defined('BASE_URL')) {
  $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
  $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
  define('BASE_URL', $scheme . '://' . $host . '/aibank-php-version');
}
if (!defined('MAIL_FROM_ADDRESS')) define('MAIL_FROM_ADDRESS', 'no-reply@localhost');
if (!defined('MAIL_FROM_NAME')) define('MAIL_FROM_NAME', APP_NAME . ' Notifications');
if (!defined('TIMEZONE')) define('TIMEZONE', 'UTC');

date_default_timezone_set(TIMEZONE);
