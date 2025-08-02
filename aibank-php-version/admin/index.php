<?php
session_start();
require_once '../config/settings.php';
require_once '../includes/functions.php';
require_once '../includes/classes/Database.php';
require_once '../includes/classes/Account.php';
require_once '../includes/classes/Loan.php';

requireAdmin();

$db = Database::getInstance();
$account = new Account();
$loan = new Loan();

$action = $_GET['action'] ?? 'overview';
$message = '';
$messageType = 'info';

// Handle form submissions
if ($_POST) {
    if (!verifyCSRFToken($_POST['csrf_token'] ?? '')) {
        $message = 'Invalid security token. Please try again.';
        $messageType = 'error';
    } else {
        switch ($action) {
            case 'create_account':
                $result = $account->createAccount($_POST['user_id'], $_POST['account_type']);
                if ($result['success']) {
                    $message = 'Account created successfully! Account Number: ' . $result['account_number'];
                    $messageType = 'success';
                } else {
                    $message = $result['error'];
                    $messageType = 'error';
                }
                break;
                
            case 'admin_transaction':
                $result = $account->createAdminTransaction(
                    $_POST['account_id'],
                    $_POST['transaction_type'],
                    $_POST['amount'],
                    $_POST['description']
                );
                if ($result['success']) {
                    $message = 'Transaction processed successfully!';
                    $messageType = 'success';
                } else {
                    $message = $result['error'];
                    $messageType = 'error';
                }
                break;
                
            case 'approve_loan':
                $result = $loan->approveLoanApplication($_POST['application_id'], $_SESSION['user_id'], $_POST['notes']);
                if ($result['success']) {
                    $message = 'Loan approved and funds disbursed successfully!';
                    $messageType = 'success';
                } else {
                    $message = $result['error'];
                    $messageType = 'error';
                }
                break;
                
            case 'reject_loan':
                $result = $loan->rejectLoanApplication($_POST['application_id'], $_SESSION['user_id'], $_POST['notes']);
                if ($result['success']) {
                    $message = 'Loan application rejected.';
                    $messageType = 'success';
                } else {
                    $message = $result['error'];
                    $messageType = 'error';
                }
                break;
        }
    }
}

// Get data based on action
switch ($action) {
    case 'users':
        $page = $_GET['page'] ?? 1;
        $search = $_GET['search'] ?? '';
        $usersData = $account->getAllAccounts($page, ADMIN_RECORDS_PER_PAGE, $search);
        break;
        
    case 'loans':
        $page = $_GET['page'] ?? 1;
        $status = $_GET['status'] ?? '';
        $loansData = $loan->getAllLoanApplications($page, ADMIN_RECORDS_PER_PAGE, $status);
        break;
        
    case 'overview':
    default:
        // Get admin statistics
        $stats = [
            'total_users' => $db->count('users'),
            'total_accounts' => $db->count('accounts'),
            'total_balance' => $db->fetch("SELECT SUM(balance) as total FROM accounts")['total'] ?? 0,
            'pending_loans' => $db->count('loan_applications', 'status = ?', ['pending']),
            'active_loans' => $db->count('loans', 'status = ?', ['active'])
        ];
        
        // Recent activities
        $recentActivities = $db->fetchAll(
            "SELECT 'transaction' as type, t.created_at, t.description, p.full_name, t.amount
             FROM transactions t 
             JOIN accounts a ON t.account_id = a.id 
             JOIN users u ON a.user_id = u.id 
             JOIN profiles p ON u.id = p.user_id 
             ORDER BY t.created_at DESC 
             LIMIT 10"
        );
        break;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Dashboard - AIBank</title>
    <link rel="stylesheet" href="../assets/css/style.css">
    <link rel="stylesheet" href="../assets/css/admin.css">
</head>
<body>
    <div class="admin-container">
        <header class="admin-header">
            <div class="admin-header-content">
                <h1>AIBank Admin Panel</h1>
                <div class="admin-user-info">
                    <span>Welcome, <?php echo htmlspecialchars($_SESSION['user_name']); ?></span>
                    <a href="/" class="btn btn-secondary">View Site</a>
                    <a href="/auth.php?action=logout" class="btn btn-danger">Logout</a>
                </div>
            </div>
        </header>
        
        <div class="admin-main">
            <aside class="admin-sidebar">
                <nav class="admin-nav">
                    <ul>
                        <li class="<?php echo $action === 'overview' ? 'active' : ''; ?>">
                            <a href="?action=overview">📊 Dashboard</a>
                        </li>
                        <li class="<?php echo $action === 'users' ? 'active' : ''; ?>">
                            <a href="?action=users">👥 User Management</a>
                        </li>
                        <li class="<?php echo $action === 'transactions' ? 'active' : ''; ?>">
                            <a href="?action=transactions">💳 Transactions</a>
                        </li>
                        <li class="<?php echo $action === 'loans' ? 'active' : ''; ?>">
                            <a href="?action=loans">🏦 Loan Management</a>
                        </li>
                        <li class="<?php echo $action === 'settings' ? 'active' : ''; ?>">
                            <a href="?action=settings">⚙️ Settings</a>
                        </li>
                    </ul>
                </nav>
            </aside>
            
            <main class="admin-content">
                <?php if ($message): ?>
                    <div class="alert alert-<?php echo $messageType; ?>">
                        <?php echo htmlspecialchars($message); ?>
                    </div>
                <?php endif; ?>
                
                <?php if ($action === 'overview'): ?>
                    <!-- Dashboard Overview -->
                    <div class="admin-stats">
                        <div class="stat-card">
                            <div class="stat-icon">👥</div>
                            <div class="stat-content">
                                <h3>Total Users</h3>
                                <p class="stat-value"><?php echo number_format($stats['total_users']); ?></p>
                            </div>
                        </div>
                        
                        <div class="stat-card">
                            <div class="stat-icon">💳</div>
                            <div class="stat-content">
                                <h3>Total Accounts</h3>
                                <p class="stat-value"><?php echo number_format($stats['total_accounts']); ?></p>
                            </div>
                        </div>
                        
                        <div class="stat-card">
                            <div class="stat-icon">💰</div>
                            <div class="stat-content">
                                <h3>Total Balance</h3>
                                <p class="stat-value"><?php echo formatCurrency($stats['total_balance']); ?></p>
                            </div>
                        </div>
                        
                        <div class="stat-card">
                            <div class="stat-icon">🏦</div>
                            <div class="stat-content">
                                <h3>Active Loans</h3>
                                <p class="stat-value"><?php echo number_format($stats['active_loans']); ?></p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="admin-sections">
                        <div class="section">
                            <h2>Recent Activities</h2>
                            <div class="activity-list">
                                <?php foreach ($recentActivities as $activity): ?>
                                    <div class="activity-item">
                                        <div class="activity-content">
                                            <p><strong><?php echo htmlspecialchars($activity['full_name']); ?></strong></p>
                                            <p><?php echo htmlspecialchars($activity['description']); ?></p>
                                            <small><?php echo timeAgo($activity['created_at']); ?></small>
                                        </div>
                                        <div class="activity-amount">
                                            <?php echo formatCurrency($activity['amount']); ?>
                                        </div>
                                    </div>
                                <?php endforeach; ?>
                            </div>
                        </div>
                        
                        <div class="section">
                            <h2>Quick Actions</h2>
                            <div class="quick-actions">
                                <a href="?action=users" class="action-card">
                                    <div class="action-icon">👥</div>
                                    <h3>User Management</h3>
                                    <p>Manage user accounts and profiles</p>
                                </a>
                                
                                <a href="?action=loans" class="action-card">
                                    <div class="action-icon">🏦</div>
                                    <h3>Loan Applications</h3>
                                    <p>Review pending loan applications</p>
                                    <?php if ($stats['pending_loans'] > 0): ?>
                                        <span class="badge"><?php echo $stats['pending_loans']; ?></span>
                                    <?php endif; ?>
                                </a>
                                
                                <a href="?action=transactions" class="action-card">
                                    <div class="action-icon">💳</div>
                                    <h3>Transaction Management</h3>
                                    <p>View and manage all transactions</p>
                                </a>
                            </div>
                        </div>
                    </div>
                    
                <?php elseif ($action === 'users'): ?>
                    <!-- User Management -->
                    <div class="section-header">
                        <h2>User Management</h2>
                        <button onclick="showCreateAccountModal()" class="btn btn-primary">Create Account</button>
                    </div>
                    
                    <div class="search-bar">
                        <form method="GET">
                            <input type="hidden" name="action" value="users">
                            <input type="text" name="search" placeholder="Search users..." value="<?php echo htmlspecialchars($_GET['search'] ?? ''); ?>">
                            <button type="submit" class="btn btn-secondary">Search</button>
                        </form>
                    </div>
                    
                    <div class="table-container">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Account Type</th>
                                    <th>Account Number</th>
                                    <th>Balance</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($usersData['accounts'] as $acc): ?>
                                    <tr>
                                        <td>
                                            <div>
                                                <strong><?php echo htmlspecialchars($acc['full_name']); ?></strong><br>
                                                <small><?php echo htmlspecialchars($acc['email']); ?></small>
                                            </div>
                                        </td>
                                        <td><?php echo ucfirst($acc['account_type']); ?></td>
                                        <td class="monospace"><?php echo htmlspecialchars($acc['account_number']); ?></td>
                                        <td><?php echo formatCurrency($acc['balance']); ?></td>
                                        <td>
                                            <span class="status-badge <?php echo $acc['status']; ?>">
                                                <?php echo ucfirst($acc['status']); ?>
                                            </span>
                                        </td>
                                        <td><?php echo date('M j, Y', strtotime($acc['created_at'])); ?></td>
                                        <td>
                                            <button onclick="showTransactionModal(<?php echo $acc['id']; ?>)" class="btn btn-sm btn-primary">Add Transaction</button>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                    
                <?php elseif ($action === 'loans'): ?>
                    <!-- Loan Management -->
                    <div class="section-header">
                        <h2>Loan Applications</h2>
                        <div class="filter-buttons">
                            <a href="?action=loans" class="btn <?php echo !$_GET['status'] ? 'btn-primary' : 'btn-secondary'; ?>">All</a>
                            <a href="?action=loans&status=pending" class="btn <?php echo $_GET['status'] === 'pending' ? 'btn-primary' : 'btn-secondary'; ?>">Pending</a>
                            <a href="?action=loans&status=approved" class="btn <?php echo $_GET['status'] === 'approved' ? 'btn-primary' : 'btn-secondary'; ?>">Approved</a>
                            <a href="?action=loans&status=rejected" class="btn <?php echo $_GET['status'] === 'rejected' ? 'btn-primary' : 'btn-secondary'; ?>">Rejected</a>
                        </div>
                    </div>
                    
                    <div class="table-container">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Applicant</th>
                                    <th>Loan Type</th>
                                    <th>Amount</th>
                                    <th>Term</th>
                                    <th>Income</th>
                                    <th>Status</th>
                                    <th>Applied</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($loansData['applications'] as $app): ?>
                                    <tr>
                                        <td>
                                            <div>
                                                <strong><?php echo htmlspecialchars($app['full_name']); ?></strong><br>
                                                <small><?php echo htmlspecialchars($app['email']); ?></small>
                                            </div>
                                        </td>
                                        <td><?php echo ucfirst($app['loan_type']); ?></td>
                                        <td><?php echo formatCurrency($app['requested_amount']); ?></td>
                                        <td><?php echo $app['loan_term_months']; ?> months</td>
                                        <td><?php echo formatCurrency($app['monthly_income']); ?></td>
                                        <td>
                                            <span class="status-badge <?php echo $app['status']; ?>">
                                                <?php echo ucfirst($app['status']); ?>
                                            </span>
                                        </td>
                                        <td><?php echo date('M j, Y', strtotime($app['created_at'])); ?></td>
                                        <td>
                                            <?php if ($app['status'] === 'pending'): ?>
                                                <button onclick="showLoanModal(<?php echo $app['id']; ?>, 'approve')" class="btn btn-sm btn-success">Approve</button>
                                                <button onclick="showLoanModal(<?php echo $app['id']; ?>, 'reject')" class="btn btn-sm btn-danger">Reject</button>
                                            <?php else: ?>
                                                <span class="text-muted">No actions</span>
                                            <?php endif; ?>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                    
                <?php endif; ?>
            </main>
        </div>
    </div>
    
    <!-- Modals -->
    <div id="createAccountModal" class="modal">
        <div class="modal-content">
            <h3>Create New Account</h3>
            <form method="POST" action="?action=create_account">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                
                <div class="form-group">
                    <label>User ID</label>
                    <input type="number" name="user_id" required>
                </div>
                
                <div class="form-group">
                    <label>Account Type</label>
                    <select name="account_type" required>
                        <option value="checking">Checking</option>
                        <option value="savings">Savings</option>
                        <option value="premium checking">Premium Checking</option>
                        <option value="premium savings">Premium Savings</option>
                        <option value="business account">Business Account</option>
                    </select>
                </div>
                
                <div class="modal-actions">
                    <button type="button" onclick="closeModal('createAccountModal')" class="btn btn-secondary">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Account</button>
                </div>
            </form>
        </div>
    </div>
    
    <div id="transactionModal" class="modal">
        <div class="modal-content">
            <h3>Add Transaction</h3>
            <form method="POST" action="?action=admin_transaction">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                <input type="hidden" name="account_id" id="transactionAccountId">
                
                <div class="form-group">
                    <label>Transaction Type</label>
                    <select name="transaction_type" required>
                        <option value="deposit">Credit (Add Money)</option>
                        <option value="withdrawal">Debit (Subtract Money)</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label>Amount</label>
                    <input type="number" name="amount" step="0.01" min="0.01" required>
                </div>
                
                <div class="form-group">
                    <label>Description</label>
                    <input type="text" name="description" required>
                </div>
                
                <div class="modal-actions">
                    <button type="button" onclick="closeModal('transactionModal')" class="btn btn-secondary">Cancel</button>
                    <button type="submit" class="btn btn-primary">Process Transaction</button>
                </div>
            </form>
        </div>
    </div>
    
    <div id="loanModal" class="modal">
        <div class="modal-content">
            <h3 id="loanModalTitle">Loan Decision</h3>
            <form method="POST" id="loanForm">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                <input type="hidden" name="application_id" id="loanApplicationId">
                
                <div class="form-group">
                    <label>Admin Notes</label>
                    <textarea name="notes" rows="4" required></textarea>
                </div>
                
                <div class="modal-actions">
                    <button type="button" onclick="closeModal('loanModal')" class="btn btn-secondary">Cancel</button>
                    <button type="submit" id="loanSubmitBtn" class="btn btn-primary">Submit</button>
                </div>
            </form>
        </div>
    </div>
    
    <script>
        function showCreateAccountModal() {
            document.getElementById('createAccountModal').style.display = 'block';
        }
        
        function showTransactionModal(accountId) {
            document.getElementById('transactionAccountId').value = accountId;
            document.getElementById('transactionModal').style.display = 'block';
        }
        
        function showLoanModal(applicationId, action) {
            document.getElementById('loanApplicationId').value = applicationId;
            document.getElementById('loanForm').action = '?action=' + action + '_loan';
            
            if (action === 'approve') {
                document.getElementById('loanModalTitle').textContent = 'Approve Loan Application';
                document.getElementById('loanSubmitBtn').textContent = 'Approve Loan';
                document.getElementById('loanSubmitBtn').className = 'btn btn-success';
            } else {
                document.getElementById('loanModalTitle').textContent = 'Reject Loan Application';
                document.getElementById('loanSubmitBtn').textContent = 'Reject Application';
                document.getElementById('loanSubmitBtn').className = 'btn btn-danger';
            }
            
            document.getElementById('loanModal').style.display = 'block';
        }
        
        function closeModal(modalId) {
            document.getElementById(modalId).style.display = 'none';
        }
        
        // Close modal when clicking outside
        window.onclick = function(event) {
            if (event.target.classList.contains('modal')) {
                event.target.style.display = 'none';
            }
        }
    </script>
</body>
</html>