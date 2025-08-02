<?php
session_start();
require_once 'config/settings.php';
require_once 'includes/functions.php';
require_once 'includes/classes/Database.php';

// Get website settings
$db = Database::getInstance();
$settings = $db->fetch("SELECT * FROM website_settings ORDER BY id DESC LIMIT 1");
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo htmlspecialchars($settings['bank_name'] ?? 'AIBank'); ?> - Secure Banking</title>
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
    <header class="header">
        <nav class="nav">
            <div class="nav-brand">
                <h1><?php echo htmlspecialchars($settings['bank_name'] ?? 'AIBank'); ?></h1>
            </div>
            <ul class="nav-menu">
                <li><a href="/">Home</a></li>
                <li><a href="/about.php">About</a></li>
                <li><a href="/services.php">Services</a></li>
                <li><a href="/contact.php">Contact</a></li>
                <?php if (isLoggedIn()): ?>
                    <li><a href="/user/dashboard.php">Dashboard</a></li>
                    <li><a href="/auth.php?action=logout">Logout</a></li>
                <?php else: ?>
                    <li><a href="/auth.php" class="btn-primary">Login</a></li>
                <?php endif; ?>
            </ul>
        </nav>
    </header>

    <main>
        <section class="hero">
            <div class="hero-content">
                <h1>Welcome to <?php echo htmlspecialchars($settings['bank_name'] ?? 'AIBank'); ?></h1>
                <p>Your trusted partner for secure online banking</p>
                <?php if (!isLoggedIn()): ?>
                    <a href="/auth.php" class="btn btn-primary">Get Started</a>
                <?php else: ?>
                    <a href="/user/dashboard.php" class="btn btn-primary">Go to Dashboard</a>
                <?php endif; ?>
            </div>
        </section>

        <section class="features">
            <div class="container">
                <h2>Banking Features</h2>
                <div class="features-grid">
                    <div class="feature-card">
                        <h3>Secure Accounts</h3>
                        <p>Multiple account types with advanced security</p>
                    </div>
                    <div class="feature-card">
                        <h3>Easy Transfers</h3>
                        <p>Internal, external, and international transfers</p>
                    </div>
                    <div class="feature-card">
                        <h3>Loan Services</h3>
                        <p>Personal, auto, home, and business loans</p>
                    </div>
                    <div class="feature-card">
                        <h3>24/7 Support</h3>
                        <p>Round-the-clock customer support</p>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <footer class="footer">
        <div class="container">
            <div class="footer-content">
                <div class="footer-section">
                    <h3><?php echo htmlspecialchars($settings['bank_name'] ?? 'AIBank'); ?></h3>
                    <p><?php echo htmlspecialchars($settings['bank_address'] ?? ''); ?></p>
                    <p>Phone: <?php echo htmlspecialchars($settings['bank_phone'] ?? ''); ?></p>
                    <p>Email: <?php echo htmlspecialchars($settings['contact_email'] ?? ''); ?></p>
                </div>
                <div class="footer-section">
                    <h4>Quick Links</h4>
                    <ul>
                        <li><a href="/about.php">About Us</a></li>
                        <li><a href="/services.php">Services</a></li>
                        <li><a href="/contact.php">Contact</a></li>
                        <li><a href="/privacy.php">Privacy Policy</a></li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; 2025 <?php echo htmlspecialchars($settings['bank_name'] ?? 'AIBank'); ?>. All rights reserved. | Member FDIC</p>
            </div>
        </div>
    </footer>
</body>
</html>