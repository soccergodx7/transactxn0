<?php
session_start();
require_once '../config/settings.php';
require_once '../includes/functions.php';
require_once '../includes/classes/Database.php';
require_once '../includes/classes/User.php';
require_once '../includes/classes/Account.php';
require_once '../includes/classes/Transaction.php';

requireLogin();

$db = Database::getInstance();
$account = new Account();
$transaction = new Transaction();

// Get user accounts and recent transactions
$userAccounts = $account->getUserAccounts($_SESSION['user_id']);
$recentTransactions = $transaction->getUserTransactions($_SESSION['user_id'], 1, 10);
$accountSummary = $account->getAccountSummary($_SESSION['user_id']);

// Get notifications
$notifications = $db->fetchAll(
    "SELECT * FROM notifications WHERE user_id = ? AND read_status = 0 ORDER BY created_at DESC LIMIT 5",
    [$_SESSION['user_id']]
);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - AIBank</title>
    <link rel="stylesheet" href="../assets/css/style.css">
    <link rel="stylesheet" href="../assets/css/dashboard.css">
</head>
<body>
    <?php include '../includes/templates/user_header.php'; ?>
    
    <div class="dashboard-container">
        <aside class="sidebar">
            <nav class="sidebar-nav">
                <ul>
                    <li class="active"><a href="/user/dashboard.php">Dashboard</a></li>
                    <li><a href="/user/accounts.php">Accounts</a></li>
                    <li><a href="/user/transactions.php">Transactions</a></li>
                    <li><a href="/user/transfers.php">Transfers</a></li>
                    <li><a href="/user/loans.php">Loans</a></li>
                    <li><a href="/user/deposits.php">Deposits</a></li>
                    <li><a href="/user/statements.php">Statements</a></li>
                    <li><a href="/user/support.php">Support</a></li>
                    <li><a href="/user/profile.php">Profile</a></li>
                    <li><a href="/user/security.php">Security</a></li>
                </ul>
            </nav>
        </aside>
        
        <main class="main-content">
            <div class="dashboard-header">
                <h1>Welcome back, <?php echo htmlspecialchars($_SESSION['user_name']); ?>!</h1>
                <p>Here's your account overview</p>
            </div>
            
            <?php if (getFlashMessage()): 
                $flash = getFlashMessage(); ?>
                <div class="alert alert-<?php echo $flash['type']; ?>">
                    <?php echo htmlspecialchars($flash['message']); ?>
                </div>
            <?php endif; ?>
            
            <!-- Account Summary Cards -->
            <div class="summary-cards">
                <div class="summary-card">
                    <div class="card-icon">💳</div>
                    <div class="card-content">
                        <h3>Total Accounts</h3>
                        <p class="card-value"><?php echo $accountSummary['total_accounts']; ?></p>
                    </div>
                </div>
                
                <div class="summary-card">
                    <div class="card-icon">💰</div>
                    <div class="card-content">
                        <h3>Total Balance</h3>
                        <p class="card-value"><?php echo formatCurrency($accountSummary['total_balance']); ?></p>
                    </div>
                </div>
                
                <div class="summary-card">
                    <div class="card-icon">✅</div>
                    <div class="card-content">
                        <h3>Active Accounts</h3>
                        <p class="card-value"><?php echo $accountSummary['active_accounts']; ?></p>
                    </div>
                </div>
                
                <div class="summary-card">
                    <div class="card-icon">🔔</div>
                    <div class="card-content">
                        <h3>Notifications</h3>
                        <p class="card-value"><?php echo count($notifications); ?></p>
                    </div>
                </div>
            </div>
            
            <!-- Quick Actions -->
            <div class="quick-actions">
                <h2>Quick Actions</h2>
                <div class="action-buttons">
                    <a href="/user/transfers.php" class="action-btn">
                        <span class="btn-icon">↗️</span>
                        Transfer Money
                    </a>
                    <a href="/user/deposits.php" class="action-btn">
                        <span class="btn-icon">📥</span>
                        Deposit Funds
                    </a>
                    <a href="/user/loans.php?action=apply" class="action-btn">
                        <span class="btn-icon">💳</span>
                        Apply for Loan
                    </a>
                    <a href="/user/statements.php" class="action-btn">
                        <span class="btn-icon">📊</span>
                        View Statements
                    </a>
                </div>
            </div>
            
            <!-- Accounts Overview -->
            <div class="accounts-section">
                <h2>Your Accounts</h2>
                <div class="accounts-grid">
                    <?php foreach ($userAccounts as $acc): ?>
                        <div class="account-card">
                            <div class="account-header">
                                <h3><?php echo htmlspecialchars($acc['account_type']); ?></h3>
                                <span class="account-number">****<?php echo substr($acc['account_number'], -4); ?></span>
                            </div>
                            <div class="account-balance">
                                <p class="balance-label">Available Balance</p>
                                <p class="balance-amount"><?php echo formatCurrency($acc['balance']); ?></p>
                            </div>
                            <div class="account-status">
                                <span class="status-badge <?php echo $acc['status']; ?>">
                                    <?php echo ucfirst($acc['status']); ?>
                                </span>
                            </div>
                        </div>
                    <?php endforeach; ?>
                    
                    <?php if (empty($userAccounts)): ?>
                        <div class="no-accounts">
                            <p>No accounts found. Contact support to create your first account.</p>
                            <a href="/user/support.php" class="btn btn-primary">Contact Support</a>
                        </div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Recent Transactions -->
            <div class="transactions-section">
                <div class="section-header">
                    <h2>Recent Transactions</h2>
                    <a href="/user/transactions.php" class="view-all-link">View All</a>
                </div>
                
                <?php if (!empty($recentTransactions['transactions'])): ?>
                    <div class="transactions-table">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Description</th>
                                    <th>Account</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($recentTransactions['transactions'] as $txn): ?>
                                    <tr>
                                        <td><?php echo date('M j, Y', strtotime($txn['created_at'])); ?></td>
                                        <td><?php echo htmlspecialchars($txn['description']); ?></td>
                                        <td>****<?php echo substr($txn['account_number'], -4); ?></td>
                                        <td class="amount <?php echo $txn['transaction_type']; ?>">
                                            <?php echo ($txn['transaction_type'] === 'deposit' ? '+' : '-') . formatCurrency($txn['amount']); ?>
                                        </td>
                                        <td>
                                            <span class="status-badge <?php echo $txn['status']; ?>">
                                                <?php echo ucfirst($txn['status']); ?>
                                            </span>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                <?php else: ?>
                    <div class="no-transactions">
                        <p>No recent transactions found.</p>
                    </div>
                <?php endif; ?>
            </div>
            
            <!-- Notifications -->
            <?php if (!empty($notifications)): ?>
                <div class="notifications-section">
                    <h2>Recent Notifications</h2>
                    <div class="notifications-list">
                        <?php foreach ($notifications as $notification): ?>
                            <div class="notification-item">
                                <div class="notification-icon">
                                    <?php
                                    $icons = [
                                        'info' => 'ℹ️',
                                        'success' => '✅',
                                        'warning' => '⚠️',
                                        'error' => '❌',
                                        'transaction' => '💳',
                                        'support' => '🎧'
                                    ];
                                    echo $icons[$notification['type']] ?? 'ℹ️';
                                    ?>
                                </div>
                                <div class="notification-content">
                                    <h4><?php echo htmlspecialchars($notification['title']); ?></h4>
                                    <p><?php echo htmlspecialchars($notification['message']); ?></p>
                                    <small><?php echo timeAgo($notification['created_at']); ?></small>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                </div>
            <?php endif; ?>
        </main>
    </div>
    
    <script src="../assets/js/dashboard.js"></script>
</body>
</html>