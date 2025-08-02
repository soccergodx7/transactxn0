<?php
/**
 * Application Settings
 */

// Application Configuration
define('APP_NAME', 'AIBank PHP');
define('APP_VERSION', '1.0.0');
define('APP_URL', 'http://localhost/aibank-php-version');

// Security Settings
define('SESSION_LIFETIME', 3600); // 1 hour
define('PASSWORD_MIN_LENGTH', 8);
define('MAX_LOGIN_ATTEMPTS', 5);
define('LOCKOUT_DURATION', 900); // 15 minutes

// File Upload Settings
define('UPLOAD_PATH', __DIR__ . '/../uploads/');
define('MAX_FILE_SIZE', 5 * 1024 * 1024); // 5MB
define('ALLOWED_IMAGE_TYPES', ['jpg', 'jpeg', 'png', 'gif']);
define('ALLOWED_DOCUMENT_TYPES', ['pdf', 'doc', 'docx']);

// Email Settings
define('SMTP_HOST', 'localhost');
define('SMTP_PORT', 587);
define('SMTP_USERNAME', '');
define('SMTP_PASSWORD', '');
define('SMTP_FROM_EMAIL', 'noreply@aibank.com');
define('SMTP_FROM_NAME', 'AIBank');

// Pagination Settings
define('RECORDS_PER_PAGE', 25);
define('ADMIN_RECORDS_PER_PAGE', 50);

// Currency Settings
define('DEFAULT_CURRENCY', 'USD');
define('CURRENCY_SYMBOL', '$');
define('DECIMAL_PLACES', 2);

// Banking Settings
define('MIN_TRANSFER_AMOUNT', 1.00);
define('MAX_TRANSFER_AMOUNT', 100000.00);
define('DAILY_TRANSFER_LIMIT', 50000.00);

// Development Settings
define('DEBUG_MODE', false);
define('LOG_ERRORS', true);
define('LOG_PATH', __DIR__ . '/../logs/');

// Timezone
date_default_timezone_set('America/New_York');

// Error Reporting
if (DEBUG_MODE) {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
} else {
    error_reporting(0);
    ini_set('display_errors', 0);
}
?>