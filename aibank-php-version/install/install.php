<?php
// Simple installer to set up database and write config/app.php
session_start();
$step = (int)($_GET['step'] ?? 1);

function write_config_app(array $cfg): bool {
  $content = "<?php\n".
    "define('DB_HOST', '" . addslashes($cfg['db_host']) . "');\n".
    "define('DB_NAME', '" . addslashes($cfg['db_name']) . "');\n".
    "define('DB_USER', '" . addslashes($cfg['db_user']) . "');\n".
    "define('DB_PASSWORD', '" . addslashes($cfg['db_pass']) . "');\n".
    "define('BASE_URL', '" . addslashes(rtrim($cfg['base_url'], '/')) . "');\n".
    "define('APP_NAME', '" . addslashes($cfg['app_name']) . "');\n".
    "define('MAIL_FROM_ADDRESS', '" . addslashes($cfg['mail_from']) . "');\n".
    "define('MAIL_FROM_NAME', '" . addslashes($cfg['mail_from_name']) . "');\n".
    "define('TIMEZONE', '" . addslashes($cfg['timezone']) . "');\n";
  return (bool)file_put_contents(__DIR__ . '/../config/app.php', $content);
}

function import_sql(PDO $pdo, string $path): void {
  $sql = file_get_contents($path);
  $pdo->exec($sql);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $cfg = [
    'db_host' => $_POST['db_host'] ?? 'localhost',
    'db_name' => $_POST['db_name'] ?? '',
    'db_user' => $_POST['db_user'] ?? '',
    'db_pass' => $_POST['db_pass'] ?? '',
    'base_url' => $_POST['base_url'] ?? '',
    'app_name' => $_POST['app_name'] ?? 'AI Bank',
    'mail_from' => $_POST['mail_from'] ?? 'no-reply@example.com',
    'mail_from_name' => $_POST['mail_from_name'] ?? 'AI Bank Notifications',
    'timezone' => $_POST['timezone'] ?? 'UTC',
    'admin_name' => $_POST['admin_name'] ?? 'Administrator',
    'admin_email' => $_POST['admin_email'] ?? '',
    'admin_password' => $_POST['admin_password'] ?? '',
  ];

  try {
    $dsn = 'mysql:host=' . $cfg['db_host'] . ';dbname=' . $cfg['db_name'] . ';charset=utf8mb4';
    $pdo = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

    import_sql($pdo, __DIR__ . '/database.sql');

    // Create admin user and default account
    $hash = password_hash($cfg['admin_password'], PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("INSERT INTO users(name, email, password_hash, role, created_at) VALUES(?,?,?,?,NOW())");
    $stmt->execute([$cfg['admin_name'], $cfg['admin_email'], $hash, 'admin']);
    $adminId = (int)$pdo->lastInsertId();
    $accNo = '10' . str_pad((string)random_int(0, 999999999), 9, '0', STR_PAD_LEFT);
    $pdo->prepare("INSERT INTO accounts(user_id, account_number, balance, currency, created_at) VALUES(?,?,?,?,NOW())")
        ->execute([$adminId, $accNo, '0.00', 'USD']);

    if (!write_config_app($cfg)) throw new Exception('Failed to write config/app.php. Check file permissions.');

    $success = true;
  } catch (Throwable $e) {
    $error = $e->getMessage();
  }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Installer • AI Bank</title>
  <link rel="stylesheet" href="../assets/css/style.css" />
</head>
<body>
  <div class="container">
    <div class="card" style="max-width:760px;margin:24px auto">
      <h1>AI Bank • Installer</h1>
      <?php if (!empty($success)): ?>
        <div class="alert success">Installation complete! <a class="btn" href="<?= htmlspecialchars($_POST['base_url'] ?? '') ?>">Go to app</a></div>
        <p class="small">Security tip: delete the /install folder after successful installation.</p>
      <?php else: ?>
        <?php if (!empty($error)): ?><div class="alert error">Error: <?= htmlspecialchars($error) ?></div><?php endif; ?>
        <form method="post">
          <h2>1) Database</h2>
          <div class="grid two">
            <div>
              <label>DB Host</label>
              <input class="input" name="db_host" value="<?= htmlspecialchars($_POST['db_host'] ?? 'localhost') ?>" required />
            </div>
            <div>
              <label>DB Name</label>
              <input class="input" name="db_name" value="<?= htmlspecialchars($_POST['db_name'] ?? '') ?>" required />
            </div>
            <div>
              <label>DB User</label>
              <input class="input" name="db_user" value="<?= htmlspecialchars($_POST['db_user'] ?? '') ?>" required />
            </div>
            <div>
              <label>DB Password</label>
              <input class="input" type="password" name="db_pass" value="<?= htmlspecialchars($_POST['db_pass'] ?? '') ?>" />
            </div>
          </div>

          <h2>2) Application</h2>
          <div class="grid two">
            <div>
              <label>Base URL (e.g. https://domain.com/aibank-php-version)</label>
              <input class="input" name="base_url" value="<?= htmlspecialchars($_POST['base_url'] ?? '') ?>" required />
            </div>
            <div>
              <label>App Name</label>
              <input class="input" name="app_name" value="<?= htmlspecialchars($_POST['app_name'] ?? 'AI Bank') ?>" required />
            </div>
            <div>
              <label>Mail From Address</label>
              <input class="input" type="email" name="mail_from" value="<?= htmlspecialchars($_POST['mail_from'] ?? 'no-reply@example.com') ?>" required />
            </div>
            <div>
              <label>Mail From Name</label>
              <input class="input" name="mail_from_name" value="<?= htmlspecialchars($_POST['mail_from_name'] ?? 'AI Bank Notifications') ?>" required />
            </div>
            <div>
              <label>Timezone</label>
              <input class="input" name="timezone" value="<?= htmlspecialchars($_POST['timezone'] ?? 'UTC') ?>" required />
            </div>
          </div>

          <h2>3) Admin User</h2>
          <div class="grid two">
            <div>
              <label>Admin Name</label>
              <input class="input" name="admin_name" value="<?= htmlspecialchars($_POST['admin_name'] ?? 'Administrator') ?>" required />
            </div>
            <div>
              <label>Admin Email</label>
              <input class="input" type="email" name="admin_email" value="<?= htmlspecialchars($_POST['admin_email'] ?? '') ?>" required />
            </div>
            <div>
              <label>Admin Password</label>
              <input class="input" type="password" name="admin_password" required />
            </div>
          </div>

          <div style="height:16px"></div>
          <button class="btn primary" type="submit">Install</button>
        </form>
      <?php endif; ?>
    </div>
  </div>
</body>
</html>
