<?php
session_start();
require_once 'config/settings.php';
require_once 'includes/functions.php';
require_once 'includes/classes/Database.php';
require_once 'includes/classes/User.php';

$user = new User();
$action = $_GET['action'] ?? 'login';
$message = '';
$messageType = 'info';

// Handle logout
if ($action === 'logout') {
    $user->logout();
    redirect('/', 'You have been logged out successfully.', 'success');
}

// Redirect if already logged in
if (isLoggedIn() && $action !== 'logout') {
    redirect('/user/dashboard.php');
}

// Handle form submissions
if ($_POST) {
    if (!verifyCSRFToken($_POST['csrf_token'] ?? '')) {
        $message = 'Invalid security token. Please try again.';
        $messageType = 'error';
    } else {
        if ($action === 'login') {
            $result = $user->login($_POST['email'], $_POST['password']);
            if ($result['success']) {
                redirect('/user/dashboard.php', 'Welcome back!', 'success');
            } else {
                $message = $result['error'];
                $messageType = 'error';
            }
        } elseif ($action === 'register') {
            $result = $user->register($_POST['email'], $_POST['password'], $_POST['full_name']);
            if ($result['success']) {
                $message = 'Registration successful! Please check your email to verify your account.';
                $messageType = 'success';
                $action = 'login'; // Switch to login form
            } else {
                $message = $result['error'];
                $messageType = 'error';
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $action === 'login' ? 'Login' : 'Register'; ?> - AIBank</title>
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="auth-page">
    <div class="auth-container">
        <div class="auth-card">
            <div class="auth-header">
                <h1>AIBank</h1>
                <h2><?php echo $action === 'login' ? 'Sign In' : 'Create Account'; ?></h2>
            </div>

            <?php if ($message): ?>
                <div class="alert alert-<?php echo $messageType; ?>">
                    <?php echo htmlspecialchars($message); ?>
                </div>
            <?php endif; ?>

            <form method="POST" class="auth-form">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                
                <?php if ($action === 'register'): ?>
                    <div class="form-group">
                        <label for="full_name">Full Name</label>
                        <input type="text" id="full_name" name="full_name" required value="<?php echo htmlspecialchars($_POST['full_name'] ?? ''); ?>">
                    </div>
                <?php endif; ?>

                <div class="form-group">
                    <label for="email">Email Address</label>
                    <input type="email" id="email" name="email" required value="<?php echo htmlspecialchars($_POST['email'] ?? ''); ?>">
                </div>

                <div class="form-group">
                    <label for="password">Password</label>
                    <input type="password" id="password" name="password" required>
                    <?php if ($action === 'register'): ?>
                        <small>Minimum 8 characters with uppercase, lowercase, and number</small>
                    <?php endif; ?>
                </div>

                <button type="submit" class="btn btn-primary btn-full">
                    <?php echo $action === 'login' ? 'Sign In' : 'Create Account'; ?>
                </button>
            </form>

            <div class="auth-footer">
                <?php if ($action === 'login'): ?>
                    <p>Don't have an account? <a href="?action=register">Sign up</a></p>
                    <p><a href="/forgot-password.php">Forgot your password?</a></p>
                <?php else: ?>
                    <p>Already have an account? <a href="?action=login">Sign in</a></p>
                <?php endif; ?>
            </div>
        </div>
    </div>
</body>
</html>