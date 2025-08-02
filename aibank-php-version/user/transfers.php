<?php
session_start();
require_once '../config/settings.php';
require_once '../includes/functions.php';
require_once '../includes/classes/Database.php';
require_once '../includes/classes/Account.php';
require_once '../includes/classes/Transfer.php';

requireLogin();

$account = new Account();
$transfer = new Transfer();

$userAccounts = $account->getUserAccounts($_SESSION['user_id']);
$action = $_GET['action'] ?? 'internal';
$message = '';
$messageType = 'info';

// Handle form submissions
if ($_POST) {
    if (!verifyCSRFToken($_POST['csrf_token'] ?? '')) {
        $message = 'Invalid security token. Please try again.';
        $messageType = 'error';
    } else {
        if ($action === 'internal') {
            $result = $transfer->internalTransfer(
                $_SESSION['user_id'],
                $_POST['from_account'],
                $_POST['to_account'],
                $_POST['amount'],
                $_POST['description']
            );
        } elseif ($action === 'external') {
            $result = $transfer->externalTransfer(
                $_SESSION['user_id'],
                $_POST['from_account'],
                $_POST['recipient_account'],
                $_POST['recipient_name'],
                $_POST['bank_name'],
                $_POST['amount'],
                $_POST['description']
            );
        } elseif ($action === 'international') {
            $recipientData = [
                'name' => $_POST['recipient_name'],
                'address' => $_POST['recipient_address'],
                'account_number' => $_POST['recipient_account'],
                'bank_name' => $_POST['bank_name'],
                'bank_address' => $_POST['bank_address'],
                'swift_code' => $_POST['swift_code'],
                'iban' => $_POST['iban'] ?? null,
                'priority' => $_POST['priority'] ?? 'normal'
            ];
            
            $result = $transfer->internationalTransfer(
                $_SESSION['user_id'],
                $_POST['from_account'],
                $recipientData,
                $_POST['amount'],
                $_POST['description']
            );
        }
        
        if (isset($result)) {
            if ($result['success']) {
                $message = 'Transfer completed successfully! Reference: ' . ($result['reference'] ?? '');
                $messageType = 'success';
            } else {
                $message = $result['error'];
                $messageType = 'error';
            }
        }
    }
}

// Get transfer history
$transferHistory = $transfer->getUserTransfers($_SESSION['user_id']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Money Transfers - AIBank</title>
    <link rel="stylesheet" href="../assets/css/style.css">
    <link rel="stylesheet" href="../assets/css/dashboard.css">
</head>
<body>
    <?php include '../includes/templates/user_header.php'; ?>
    
    <div class="dashboard-container">
        <aside class="sidebar">
            <nav class="sidebar-nav">
                <ul>
                    <li><a href="/user/dashboard.php">Dashboard</a></li>
                    <li><a href="/user/accounts.php">Accounts</a></li>
                    <li><a href="/user/transactions.php">Transactions</a></li>
                    <li class="active"><a href="/user/transfers.php">Transfers</a></li>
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
                <h1>Money Transfers</h1>
                <p>Transfer money between accounts or to external recipients</p>
            </div>
            
            <?php if ($message): ?>
                <div class="alert alert-<?php echo $messageType; ?>">
                    <?php echo htmlspecialchars($message); ?>
                </div>
            <?php endif; ?>
            
            <!-- Transfer Type Tabs -->
            <div class="transfer-tabs">
                <div class="tab-buttons">
                    <button class="tab-btn <?php echo $action === 'internal' ? 'active' : ''; ?>" 
                            onclick="showTab('internal')">Between My Accounts</button>
                    <button class="tab-btn <?php echo $action === 'external' ? 'active' : ''; ?>" 
                            onclick="showTab('external')">External Transfer</button>
                    <button class="tab-btn <?php echo $action === 'international' ? 'active' : ''; ?>" 
                            onclick="showTab('international')">International</button>
                    <button class="tab-btn <?php echo $action === 'history' ? 'active' : ''; ?>" 
                            onclick="showTab('history')">Transfer History</button>
                </div>
                
                <!-- Internal Transfer -->
                <div id="internal-tab" class="tab-content <?php echo $action === 'internal' ? 'active' : ''; ?>">
                    <div class="card">
                        <h3>Transfer Between Your Accounts</h3>
                        <form method="POST" action="?action=internal">
                            <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label>From Account</label>
                                    <select name="from_account" required>
                                        <option value="">Select account</option>
                                        <?php foreach ($userAccounts as $acc): ?>
                                            <option value="<?php echo $acc['id']; ?>">
                                                <?php echo htmlspecialchars($acc['account_type']); ?> 
                                                (****<?php echo substr($acc['account_number'], -4); ?>) 
                                                - <?php echo formatCurrency($acc['balance']); ?>
                                            </option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>
                                
                                <div class="form-group">
                                    <label>To Account</label>
                                    <select name="to_account" required>
                                        <option value="">Select account</option>
                                        <?php foreach ($userAccounts as $acc): ?>
                                            <option value="<?php echo $acc['id']; ?>">
                                                <?php echo htmlspecialchars($acc['account_type']); ?> 
                                                (****<?php echo substr($acc['account_number'], -4); ?>)
                                            </option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label>Amount</label>
                                <input type="number" name="amount" step="0.01" min="<?php echo MIN_TRANSFER_AMOUNT; ?>" 
                                       max="<?php echo MAX_TRANSFER_AMOUNT; ?>" required>
                                <small>Min: <?php echo formatCurrency(MIN_TRANSFER_AMOUNT); ?>, Max: <?php echo formatCurrency(MAX_TRANSFER_AMOUNT); ?></small>
                            </div>
                            
                            <div class="form-group">
                                <label>Description (Optional)</label>
                                <input type="text" name="description" maxlength="255">
                            </div>
                            
                            <button type="submit" class="btn btn-primary">Transfer Funds</button>
                        </form>
                    </div>
                </div>
                
                <!-- External Transfer -->
                <div id="external-tab" class="tab-content <?php echo $action === 'external' ? 'active' : ''; ?>">
                    <div class="card">
                        <h3>Transfer to External Account</h3>
                        <form method="POST" action="?action=external">
                            <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                            
                            <div class="form-group">
                                <label>From Account</label>
                                <select name="from_account" required>
                                    <option value="">Select account</option>
                                    <?php foreach ($userAccounts as $acc): ?>
                                        <option value="<?php echo $acc['id']; ?>">
                                            <?php echo htmlspecialchars($acc['account_type']); ?> 
                                            (****<?php echo substr($acc['account_number'], -4); ?>) 
                                            - <?php echo formatCurrency($acc['balance']); ?>
                                        </option>
                                    <?php endforeach; ?>
                                </select>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Recipient Name</label>
                                    <input type="text" name="recipient_name" required>
                                </div>
                                
                                <div class="form-group">
                                    <label>Recipient Account Number</label>
                                    <input type="text" name="recipient_account" required>
                                </div>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Bank Name</label>
                                    <input type="text" name="bank_name" required>
                                </div>
                                
                                <div class="form-group">
                                    <label>Amount</label>
                                    <input type="number" name="amount" step="0.01" min="<?php echo MIN_TRANSFER_AMOUNT; ?>" 
                                           max="<?php echo MAX_TRANSFER_AMOUNT; ?>" required>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label>Description</label>
                                <input type="text" name="description" required>
                            </div>
                            
                            <button type="submit" class="btn btn-primary">Send Transfer</button>
                        </form>
                    </div>
                </div>
                
                <!-- International Transfer -->
                <div id="international-tab" class="tab-content <?php echo $action === 'international' ? 'active' : ''; ?>">
                    <div class="card">
                        <h3>International Wire Transfer</h3>
                        <div class="alert alert-info">
                            <p>International transfers require admin approval and may take 1-3 business days to process.</p>
                        </div>
                        
                        <form method="POST" action="?action=international">
                            <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                            
                            <div class="form-group">
                                <label>From Account</label>
                                <select name="from_account" required>
                                    <option value="">Select account</option>
                                    <?php foreach ($userAccounts as $acc): ?>
                                        <option value="<?php echo $acc['id']; ?>">
                                            <?php echo htmlspecialchars($acc['account_type']); ?> 
                                            (****<?php echo substr($acc['account_number'], -4); ?>) 
                                            - <?php echo formatCurrency($acc['balance']); ?>
                                        </option>
                                    <?php endforeach; ?>
                                </select>
                            </div>
                            
                            <h4>Recipient Information</h4>
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Recipient Name</label>
                                    <input type="text" name="recipient_name" required>
                                </div>
                                
                                <div class="form-group">
                                    <label>Recipient Account Number</label>
                                    <input type="text" name="recipient_account" required>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label>Recipient Address</label>
                                <textarea name="recipient_address" rows="3" required></textarea>
                            </div>
                            
                            <h4>Bank Information</h4>
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Bank Name</label>
                                    <input type="text" name="bank_name" required>
                                </div>
                                
                                <div class="form-group">
                                    <label>SWIFT Code</label>
                                    <input type="text" name="swift_code" required>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label>Bank Address</label>
                                <textarea name="bank_address" rows="3" required></textarea>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label>IBAN (Optional)</label>
                                    <input type="text" name="iban">
                                </div>
                                
                                <div class="form-group">
                                    <label>Priority</label>
                                    <select name="priority">
                                        <option value="normal">Normal</option>
                                        <option value="urgent">Urgent (+$25 fee)</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Amount</label>
                                    <input type="number" name="amount" step="0.01" min="<?php echo MIN_TRANSFER_AMOUNT; ?>" 
                                           max="<?php echo MAX_TRANSFER_AMOUNT; ?>" required>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label>Purpose of Transfer</label>
                                <select name="description" required>
                                    <option value="">Select purpose</option>
                                    <option value="Family Support">Family Support</option>
                                    <option value="Business Payment">Business Payment</option>
                                    <option value="Investment">Investment</option>
                                    <option value="Education">Education</option>
                                    <option value="Medical">Medical</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            
                            <button type="submit" class="btn btn-primary">Submit for Approval</button>
                        </form>
                    </div>
                </div>
                
                <!-- Transfer History -->
                <div id="history-tab" class="tab-content <?php echo $action === 'history' ? 'active' : ''; ?>">
                    <div class="card">
                        <h3>Transfer History</h3>
                        
                        <?php if (!empty($transferHistory)): ?>
                            <div class="table-responsive">
                                <table class="table">
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Type</th>
                                            <th>From</th>
                                            <th>To</th>
                                            <th>Amount</th>
                                            <th>Reference</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <?php foreach ($transferHistory as $hist): ?>
                                            <tr>
                                                <td><?php echo date('M j, Y', strtotime($hist['created_at'])); ?></td>
                                                <td>
                                                    <span class="transfer-type-badge <?php echo $hist['transfer_type']; ?>">
                                                        <?php echo ucfirst($hist['transfer_type']); ?>
                                                    </span>
                                                </td>
                                                <td>****<?php echo substr($hist['from_account_number'], -4); ?></td>
                                                <td>
                                                    <?php if ($hist['transfer_type'] === 'internal'): ?>
                                                        ****<?php echo substr($hist['to_account_number'], -4); ?>
                                                    <?php else: ?>
                                                        <?php echo htmlspecialchars($hist['recipient_name'] ?? 'External'); ?>
                                                    <?php endif; ?>
                                                </td>
                                                <td><?php echo formatCurrency($hist['amount']); ?></td>
                                                <td class="reference"><?php echo htmlspecialchars($hist['reference_number']); ?></td>
                                                <td>
                                                    <span class="status-badge <?php echo $hist['status']; ?>">
                                                        <?php echo ucfirst($hist['status']); ?>
                                                    </span>
                                                </td>
                                            </tr>
                                        <?php endforeach; ?>
                                    </tbody>
                                </table>
                            </div>
                        <?php else: ?>
                            <div class="no-data">
                                <p>No transfer history found.</p>
                            </div>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
        </main>
    </div>
    
    <script>
        function showTab(tabName) {
            // Hide all tabs
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.remove('active');
            });
            
            // Remove active class from all buttons
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            
            // Show selected tab
            document.getElementById(tabName + '-tab').classList.add('active');
            event.target.classList.add('active');
            
            // Update URL
            window.history.replaceState({}, '', '?action=' + tabName);
        }
        
        // Form validation
        document.querySelectorAll('form').forEach(form => {
            form.addEventListener('submit', function(e) {
                const fromAccount = form.querySelector('select[name="from_account"]');
                const toAccount = form.querySelector('select[name="to_account"]');
                
                if (fromAccount && toAccount && fromAccount.value === toAccount.value && toAccount.value !== '') {
                    e.preventDefault();
                    alert('Source and destination accounts cannot be the same.');
                }
            });
        });
    </script>
    
    <style>
        .transfer-tabs {
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        
        .tab-buttons {
            display: flex;
            background: #f8f9fa;
            border-bottom: 1px solid #e1e5e9;
        }
        
        .tab-btn {
            flex: 1;
            padding: 1rem;
            border: none;
            background: transparent;
            cursor: pointer;
            font-weight: 500;
            transition: all 0.3s;
        }
        
        .tab-btn:hover {
            background: rgba(102, 126, 234, 0.1);
        }
        
        .tab-btn.active {
            background: #667eea;
            color: white;
        }
        
        .tab-content {
            display: none;
            padding: 2rem;
        }
        
        .tab-content.active {
            display: block;
        }
        
        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1rem;
        }
        
        .transfer-type-badge {
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            font-size: 0.8rem;
            font-weight: 500;
        }
        
        .transfer-type-badge.internal {
            background: #e3f2fd;
            color: #1976d2;
        }
        
        .transfer-type-badge.external {
            background: #f3e5f5;
            color: #7b1fa2;
        }
        
        .transfer-type-badge.international {
            background: #fff3e0;
            color: #f57c00;
        }
        
        .reference {
            font-family: monospace;
            font-size: 0.9rem;
        }
        
        .no-data {
            text-align: center;
            padding: 2rem;
            color: #666;
        }
        
        .table-responsive {
            overflow-x: auto;
        }
        
        @media (max-width: 768px) {
            .tab-buttons {
                flex-wrap: wrap;
            }
            
            .tab-btn {
                flex: 1 1 50%;
            }
            
            .form-row {
                grid-template-columns: 1fr;
            }
            
            .tab-content {
                padding: 1rem;
            }
        }
    </style>
</body>
</html>