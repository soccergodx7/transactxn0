<?php
/**
 * AIBank PHP Installation Script
 * Complete automated installation system
 */

session_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

class Installer {
    private $step = 1;
    private $errors = [];
    private $success = [];
    
    public function __construct() {
        $this->step = isset($_GET['step']) ? (int)$_GET['step'] : 1;
    }
    
    public function run() {
        switch($this->step) {
            case 1:
                $this->showWelcome();
                break;
            case 2:
                $this->checkRequirements();
                break;
            case 3:
                $this->setupDatabase();
                break;
            case 4:
                $this->createAdmin();
                break;
            case 5:
                $this->finalizeInstallation();
                break;
            default:
                $this->showWelcome();
        }
    }
    
    private function showWelcome() {
        echo $this->getHeader();
        ?>
        <div class="container">
            <div class="card">
                <h1>Welcome to AIBank PHP Installation</h1>
                <p>This installer will guide you through setting up your banking application.</p>
                
                <div class="features">
                    <h3>Features included:</h3>
                    <ul>
                        <li>Complete banking system with accounts and transactions</li>
                        <li>User authentication and profile management</li>
                        <li>Money transfers (internal, external, international)</li>
                        <li>Loan application and management system</li>
                        <li>KYC document verification</li>
                        <li>Admin dashboard with comprehensive controls</li>
                        <li>Email notifications and alerts</li>
                        <li>PDF statement generation</li>
                        <li>Support ticket system</li>
                        <li>Multi-currency support</li>
                    </ul>
                </div>
                
                <div class="requirements">
                    <h3>System Requirements:</h3>
                    <ul>
                        <li>PHP 7.4 or higher</li>
                        <li>MySQL 5.7 or higher</li>
                        <li>Apache/Nginx web server</li>
                        <li>mod_rewrite enabled</li>
                        <li>GD extension for image processing</li>
                        <li>PDO MySQL extension</li>
                        <li>Mail function enabled</li>
                        <li>Writable upload directories</li>
                    </ul>
                </div>
                
                <a href="?step=2" class="btn btn-primary">Start Installation</a>
            </div>
        </div>
        <?php
        echo $this->getFooter();
    }
    
    private function checkRequirements() {
        $checks = [
            'PHP Version' => version_compare(PHP_VERSION, '7.4.0', '>='),
            'PDO Extension' => extension_loaded('pdo'),
            'PDO MySQL' => extension_loaded('pdo_mysql'),
            'GD Extension' => extension_loaded('gd'),
            'JSON Extension' => extension_loaded('json'),
            'Mail Function' => function_exists('mail'),
            'Config Directory Writable' => is_writable('../config/'),
            'Uploads Directory Writable' => is_writable('../uploads/') || mkdir('../uploads/', 0755, true),
            'Logs Directory Writable' => is_writable('../logs/') || mkdir('../logs/', 0755, true)
        ];
        
        $allPassed = true;
        foreach($checks as $check => $result) {
            if(!$result) {
                $allPassed = false;
                $this->errors[] = "$check failed";
            }
        }
        
        echo $this->getHeader();
        ?>
        <div class="container">
            <div class="card">
                <h1>System Requirements Check</h1>
                
                <table class="requirements-table">
                    <?php foreach($checks as $check => $result): ?>
                    <tr class="<?php echo $result ? 'success' : 'error'; ?>">
                        <td><?php echo $check; ?></td>
                        <td><?php echo $result ? '✓ Pass' : '✗ Fail'; ?></td>
                    </tr>
                    <?php endforeach; ?>
                </table>
                
                <?php if($allPassed): ?>
                    <div class="success-message">All requirements met! You can proceed with the installation.</div>
                    <a href="?step=3" class="btn btn-primary">Continue to Database Setup</a>
                <?php else: ?>
                    <div class="error-message">Some requirements are not met. Please fix them before continuing.</div>
                    <a href="?step=2" class="btn btn-secondary">Recheck Requirements</a>
                <?php endif; ?>
            </div>
        </div>
        <?php
        echo $this->getFooter();
    }
    
    private function setupDatabase() {
        if($_POST) {
            $host = $_POST['db_host'] ?? '';
            $port = $_POST['db_port'] ?? '';
            $database = $_POST['db_name'] ?? '';
            $username = $_POST['db_user'] ?? '';
            $password = $_POST['db_pass'] ?? '';
            
            try {
                // Test connection
                $pdo = new PDO("mysql:host=$host;port=$port", $username, $password);
                $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
                
                // Create database if it doesn't exist
                $pdo->exec("CREATE DATABASE IF NOT EXISTS `$database` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
                $pdo->exec("USE `$database`");
                
                // Run SQL file with multi-query support
                $sql = file_get_contents('database.sql');
                
                // Remove comments and normalize line endings
                $lines = explode("\n", str_replace("\r\n", "\n", $sql));
                $cleanLines = [];
                foreach($lines as $line) {
                    $line = trim($line);
                    if(!empty($line) && strpos($line, '--') !== 0) {
                        $cleanLines[] = $line;
                    }
                }
                $cleanSql = implode("\n", $cleanLines);
                
                // Split by statements but handle triggers properly
                $statements = [];
                $currentStatement = '';
                $inTrigger = false;
                
                foreach(explode(';', $cleanSql) as $part) {
                    $currentStatement .= $part;
                    
                    if(stripos($currentStatement, 'CREATE TRIGGER') !== false) {
                        $inTrigger = true;
                    }
                    
                    if($inTrigger && stripos($part, 'END') !== false) {
                        $inTrigger = false;
                        $currentStatement .= ';';
                        $statements[] = trim($currentStatement);
                        $currentStatement = '';
                    } elseif(!$inTrigger && !empty(trim($currentStatement))) {
                        $statements[] = trim($currentStatement);
                        $currentStatement = '';
                    } else {
                        $currentStatement .= ';';
                    }
                }
                
                // Execute each statement
                foreach($statements as $statement) {
                    $statement = trim($statement);
                    if(!empty($statement)) {
                        $pdo->exec($statement);
                    }
                }
                
                // Create config file
                $config = $this->generateConfigFile($host, $port, $database, $username, $password);
                if(file_put_contents('../config/database.php', $config)) {
                    $this->success[] = "Database setup completed successfully!";
                    header("Location: ?step=4");
                    exit;
                } else {
                    $this->errors[] = "Could not write config file. Please check permissions.";
                }
                
            } catch(Exception $e) {
                $this->errors[] = "Database error: " . $e->getMessage();
            }
        }
        
        echo $this->getHeader();
        ?>
        <div class="container">
            <div class="card">
                <h1>Database Configuration</h1>
                
                <?php if($this->errors): ?>
                    <div class="error-message">
                        <?php foreach($this->errors as $error): ?>
                            <p><?php echo htmlspecialchars($error); ?></p>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
                
                <form method="POST">
                    <div class="form-group">
                        <label>Database Host:</label>
                        <input type="text" name="db_host" value="<?php echo $_POST['db_host'] ?? ''; ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label>Database Port:</label>
                        <input type="text" name="db_port" value="<?php echo $_POST['db_port'] ?? ''; ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label>Database Name:</label>
                        <input type="text" name="db_name" value="<?php echo $_POST['db_name'] ?? ''; ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label>Database Username:</label>
                        <input type="text" name="db_user" value="<?php echo $_POST['db_user'] ?? ''; ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label>Database Password:</label>
                        <input type="password" name="db_pass" value="<?php echo $_POST['db_pass'] ?? ''; ?>">
                    </div>
                    
                    <button type="submit" class="btn btn-primary">Setup Database</button>
                </form>
            </div>
        </div>
        <?php
        echo $this->getFooter();
    }
    
    private function createAdmin() {
        if($_POST) {
            require_once '../config/database.php';
            
            $fullName = $_POST['admin_name'] ?? '';
            $email = $_POST['admin_email'] ?? '';
            $adminPassword = $_POST['admin_password'] ?? '';
            $confirmPassword = $_POST['confirm_password'] ?? '';
            
            if($adminPassword !== $confirmPassword) {
                $this->errors[] = "Passwords do not match";
            } elseif(strlen($adminPassword) < 8) {
                $this->errors[] = "Password must be at least 8 characters";
            } else {
                try {
                    // Use the database config variables, not form variables
                    $pdo = new PDO($dsn, $username, $password, $options);
                    
                    // Create admin user
                    $uuid = $this->generateUUID();
                    $passwordHash = password_hash($adminPassword, PASSWORD_DEFAULT);
                    
                    $stmt = $pdo->prepare("INSERT INTO users (uuid, email, password_hash, role, email_verified) VALUES (?, ?, ?, 'admin', 1)");
                    $stmt->execute([$uuid, $email, $passwordHash]);
                    $userId = $pdo->lastInsertId();
                    
                    // Create admin profile
                    $stmt = $pdo->prepare("INSERT INTO profiles (user_id, full_name) VALUES (?, ?)");
                    $stmt->execute([$userId, $fullName]);
                    
                    $this->success[] = "Admin account created successfully!";
                    header("Location: ?step=5");
                    exit;
                    
                } catch(Exception $e) {
                    $this->errors[] = "Error creating admin: " . $e->getMessage();
                }
            }
        }
        
        echo $this->getHeader();
        ?>
        <div class="container">
            <div class="card">
                <h1>Create Administrator Account</h1>
                
                <?php if($this->errors): ?>
                    <div class="error-message">
                        <?php foreach($this->errors as $error): ?>
                            <p><?php echo htmlspecialchars($error); ?></p>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
                
                <form method="POST">
                    <div class="form-group">
                        <label>Full Name:</label>
                        <input type="text" name="admin_name" value="<?php echo $_POST['admin_name'] ?? ''; ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label>Email Address:</label>
                        <input type="email" name="admin_email" value="<?php echo $_POST['admin_email'] ?? ''; ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label>Password:</label>
                        <input type="password" name="admin_password" required>
                        <small>Minimum 8 characters</small>
                    </div>
                    
                    <div class="form-group">
                        <label>Confirm Password:</label>
                        <input type="password" name="confirm_password" required>
                    </div>
                    
                    <button type="submit" class="btn btn-primary">Create Admin Account</button>
                </form>
            </div>
        </div>
        <?php
        echo $this->getFooter();
    }
    
    private function finalizeInstallation() {
        // Create .htaccess files
        $this->createHtaccessFiles();
        
        // Set permissions
        chmod('../uploads', 0755);
        chmod('../logs', 0755);
        
        echo $this->getHeader();
        ?>
        <div class="container">
            <div class="card">
                <h1>Installation Complete!</h1>
                
                <div class="success-message">
                    <h3>🎉 AIBank PHP has been successfully installed!</h3>
                    <p>Your banking application is now ready to use.</p>
                </div>
                
                <div class="installation-info">
                    <h3>What's Next?</h3>
                    <ul>
                        <li><strong>Access Admin Panel:</strong> <a href="../admin/" target="_blank">../admin/</a></li>
                        <li><strong>Access User Interface:</strong> <a href="../" target="_blank">../</a></li>
                        <li><strong>Documentation:</strong> Check the documentation folder for user and admin guides</li>
                    </ul>
                    
                    <h3>Security Recommendations:</h3>
                    <ul>
                        <li>Delete the install directory for security</li>
                        <li>Change default database passwords</li>
                        <li>Configure SSL/HTTPS</li>
                        <li>Set up regular backups</li>
                        <li>Review file permissions</li>
                    </ul>
                    
                    <h3>Default Login:</h3>
                    <p>Use the admin credentials you created in the previous step to access the admin panel.</p>
                </div>
                
                <div class="actions">
                    <a href="../" class="btn btn-primary">Go to Application</a>
                    <a href="../admin/" class="btn btn-secondary">Go to Admin Panel</a>
                </div>
                
                <div class="delete-installer">
                    <h3>⚠️ Important Security Step</h3>
                    <p>For security reasons, please delete the entire <code>install</code> directory after installation.</p>
                    <button onclick="deleteInstaller()" class="btn btn-danger">Delete Installer</button>
                </div>
            </div>
        </div>
        
        <script>
        function deleteInstaller() {
            if(confirm('Are you sure you want to delete the installer? This action cannot be undone.')) {
                fetch('delete_installer.php', {method: 'POST'})
                .then(response => response.json())
                .then(data => {
                    if(data.success) {
                        alert('Installer deleted successfully!');
                        window.location.href = '../';
                    } else {
                        alert('Could not delete installer automatically. Please delete manually.');
                    }
                });
            }
        }
        </script>
        <?php
        echo $this->getFooter();
    }
    
    private function generateConfigFile($host, $port, $database, $username, $password) {
        return "<?php
/**
 * Database Configuration
 * Generated by AIBank PHP Installer
 */

\$host = '$host';
\$port = '$port';
\$database = '$database';
\$username = '$username';
\$password = '$password';

\$dsn = \"mysql:host=\$host;port=\$port;dbname=\$database;charset=utf8mb4\";

\$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

try {
    \$pdo = new PDO(\$dsn, \$username, \$password, \$options);
} catch (PDOException \$e) {
    die('Database connection failed: ' . \$e->getMessage());
}
?>";
    }
    
    private function createHtaccessFiles() {
        // Main .htaccess
        $mainHtaccess = "RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ index.php [QSA,L]

# Security Headers
Header always set X-Content-Type-Options nosniff
Header always set X-Frame-Options DENY
Header always set X-XSS-Protection \"1; mode=block\"

# Prevent access to sensitive files
<Files ~ \"\\.(env|log|sql|md)$\">
    Order allow,deny
    Deny from all
</Files>";

        file_put_contents('../.htaccess', $mainHtaccess);
        
        // Config directory protection
        $configHtaccess = "Order deny,allow
Deny from all";
        
        file_put_contents('../config/.htaccess', $configHtaccess);
    }
    
    private function generateUUID() {
        return sprintf('%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
            mt_rand(0, 0xffff), mt_rand(0, 0xffff),
            mt_rand(0, 0xffff),
            mt_rand(0, 0x0fff) | 0x4000,
            mt_rand(0, 0x3fff) | 0x8000,
            mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
        );
    }
    
    private function getHeader() {
        return '<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AIBank PHP Installation</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; }
        .card { background: white; border-radius: 10px; padding: 40px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
        h1 { color: #333; margin-bottom: 20px; text-align: center; }
        h3 { color: #555; margin: 20px 0 10px; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 5px; font-weight: 500; color: #555; }
        input { width: 100%; padding: 12px; border: 2px solid #ddd; border-radius: 5px; font-size: 16px; }
        input:focus { border-color: #667eea; outline: none; }
        .btn { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; border: none; cursor: pointer; font-size: 16px; margin: 10px 5px; transition: background 0.3s; }
        .btn:hover { background: #5a6fd8; }
        .btn-secondary { background: #6c757d; }
        .btn-danger { background: #dc3545; }
        .btn-primary { background: #667eea; }
        .error-message { background: #f8d7da; color: #721c24; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .success-message { background: #d4edda; color: #155724; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .requirements-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .requirements-table td { padding: 10px; border: 1px solid #ddd; }
        .requirements-table .success { background: #d4edda; }
        .requirements-table .error { background: #f8d7da; }
        ul { margin-left: 20px; }
        li { margin: 5px 0; }
        .features, .requirements { margin: 20px 0; }
        .installation-info { margin: 30px 0; }
        .actions { text-align: center; margin: 30px 0; }
        .delete-installer { background: #fff3cd; padding: 20px; border-radius: 5px; margin: 30px 0; text-align: center; }
        small { color: #666; font-size: 14px; }
        code { background: #f1f1f1; padding: 2px 5px; border-radius: 3px; }
    </style>
</head>
<body>';
    }
    
    private function getFooter() {
        return '</body></html>';
    }
}

$installer = new Installer();
$installer->run();
?>