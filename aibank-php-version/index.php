<?php
session_start();
require __DIR__ . '/config/config.php';
require __DIR__ . '/includes/classes/Database.php';
require __DIR__ . '/includes/classes/Security.php';
require __DIR__ . '/includes/classes/Mailer.php';
require __DIR__ . '/includes/classes/User.php';
require __DIR__ . '/includes/classes/Auth.php';
require __DIR__ . '/includes/classes/Account.php';
require __DIR__ . '/includes/classes/Transaction.php';
require __DIR__ . '/includes/functions.php';

// Security headers
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer-when-downgrade');

$route = trim($_GET['route'] ?? 'home', '/');
$currentUser = Auth::user();

// Handle POST actions
if (is_post()) {
  if (!Security::validateCsrf($_POST['csrf_token'] ?? '')) { flash_set('error', 'Invalid session token.'); redirect('/'); }
  switch ($route) {
    case 'auth/login':
      $ok = Auth::login($_POST['email'] ?? '', $_POST['password'] ?? '');
      if ($ok) { flash_set('success', 'Welcome back!'); redirect('/dashboard'); }
      flash_set('error', 'Invalid credentials.'); redirect('/auth/login');
    case 'auth/register':
      $ok = Auth::register(trim($_POST['name'] ?? ''), trim($_POST['email'] ?? ''), $_POST['password'] ?? '');
      if ($ok) { flash_set('success', 'Account created. Please login.'); redirect('/auth/login'); }
      flash_set('error', 'Registration failed. Email may already be in use.'); redirect('/auth/register');
    case 'auth/forgot':
      Auth::forgotPassword(trim($_POST['email'] ?? ''));
      flash_set('success', 'If the email exists, a reset link has been sent.');
      redirect('/auth/forgot');
    case 'auth/reset':
      $token = $_POST['token'] ?? '';
      $pass = $_POST['password'] ?? '';
      if (strlen($pass) < 8) { flash_set('error', 'Password must be at least 8 characters.'); redirect('/auth/reset?token=' . urlencode($token)); }
      $ok = Auth::resetPassword($token, $pass);
      if ($ok) { flash_set('success', 'Password updated. You can login now.'); redirect('/auth/login'); }
      flash_set('error', 'Reset link invalid or expired.'); redirect('/auth/forgot');
    case 'transfer':
      Auth::requireAuth();
      $amount = (float)($_POST['amount'] ?? 0);
      $toAcc = trim($_POST['to_account'] ?? '');
      $desc = trim($_POST['description'] ?? 'Transfer');
      if ($amount <= 0) { flash_set('error', 'Amount must be greater than zero.'); redirect('/transfer'); }
      $pdo = Database::connection();
      try {
        Database::begin();
        $fromAcc = Account::byUser($currentUser['id'])[0] ?? Account::getOrCreateDefaultAccount($currentUser['id']);
        $stmt = $pdo->prepare('SELECT * FROM accounts WHERE id = ? FOR UPDATE');
        $stmt->execute([$fromAcc['id']]);
        $fromAcc = $stmt->fetch();
        if (!$fromAcc || $fromAcc['balance'] < $amount) { throw new Exception('Insufficient funds.'); }

        $target = Account::findByAccountNumber($toAcc);
        if (!$target) { throw new Exception('Destination account not found.'); }

        // Debit sender
        $pdo->prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?')->execute([$amount, $fromAcc['id']]);
        Transaction::create((int)$fromAcc['id'], 'debit', $amount, $desc);
        // Credit recipient
        $pdo->prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?')->execute([$amount, $target['id']]);
        Transaction::create((int)$target['id'], 'credit', $amount, 'Incoming: ' . $desc);

        Database::commit();

        // Send email alert to sender
        $user = $currentUser;
        $mailer = new Mailer();
        $tx = ['amount' => $amount, 'account' => $fromAcc['account_number'], 'description' => $desc, 'type' => 'debit', 'created_at' => date('Y-m-d H:i:s')];
        $mailer->sendTransactionAlert($user['email'], $user['name'], $tx);

        flash_set('success', 'Transfer completed successfully.');
        redirect('/transactions');
      } catch (Throwable $e) {
        Database::rollback();
        flash_set('error', 'Transfer failed: ' . $e->getMessage());
        redirect('/transfer');
      }
  }
}

// Render views
$flashSuccess = flash_get('success');
$flashError = flash_get('error');

include __DIR__ . '/templates/partials/header.php';

switch ($route) {
  case '':
  case 'home':
    include __DIR__ . '/views/home.php';
    break;
  case 'auth/login':
    include __DIR__ . '/views/auth/login.php';
    break;
  case 'auth/register':
    include __DIR__ . '/views/auth/register.php';
    break;
  case 'auth/forgot':
    include __DIR__ . '/views/auth/forgot_password.php';
    break;
  case 'auth/reset':
    include __DIR__ . '/views/auth/reset_password.php';
    break;
  case 'dashboard':
    Auth::requireAuth();
    include __DIR__ . '/views/dashboard.php';
    break;
  case 'transfer':
    Auth::requireAuth();
    include __DIR__ . '/views/transfer.php';
    break;
  case 'transactions':
    Auth::requireAuth();
    include __DIR__ . '/views/transactions.php';
    break;
  case 'auth/logout':
    Auth::logout();
    flash_set('success', 'You have been logged out.');
    redirect('/');
  default:
    http_response_code(404);
    echo '<div class="container"><h1>404 Not Found</h1><p>The page you requested was not found.</p></div>';
}

include __DIR__ . '/templates/partials/footer.php';
