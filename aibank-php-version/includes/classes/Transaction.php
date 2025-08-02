<?php
/**
 * Transaction Management Class
 */

class Transaction {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance();
    }
    
    /**
     * Create new transaction
     */
    public function createTransaction($accountId, $transactionType, $amount, $description, $recipientName = null, $recipientAccount = null) {
        try {
            $this->db->beginTransaction();
            
            // Verify account exists and is active
            $account = $this->db->fetch("SELECT * FROM accounts WHERE id = ?", [$accountId]);
            if (!$account || $account['status'] !== 'active') {
                throw new Exception('Invalid or inactive account');
            }
            
            // Check balance for withdrawals
            if ($transactionType === 'withdrawal' && $account['balance'] < $amount) {
                throw new Exception('Insufficient funds');
            }
            
            // Update account balance
            $newBalance = $transactionType === 'deposit' 
                ? $account['balance'] + $amount 
                : $account['balance'] - $amount;
            
            $this->db->update('accounts', ['balance' => $newBalance], 'id = ?', [$accountId]);
            
            // Create transaction record
            $transactionData = [
                'account_id' => $accountId,
                'transaction_type' => $transactionType,
                'amount' => $amount,
                'description' => $description,
                'reference_number' => generateReferenceNumber('TXN'),
                'recipient_name' => $recipientName,
                'recipient_account' => $recipientAccount,
                'status' => 'completed'
            ];
            
            $transactionId = $this->db->insert('transactions', $transactionData);
            
            // Send transaction notification email
            $this->sendTransactionNotification($account, $transactionData, $newBalance);
            
            $this->db->commit();
            
            return ['success' => true, 'transaction_id' => $transactionId, 'new_balance' => $newBalance];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Get user transactions
     */
    public function getUserTransactions($userId, $page = 1, $perPage = RECORDS_PER_PAGE, $accountId = null) {
        $offset = ($page - 1) * $perPage;
        
        $accountClause = $accountId ? 'AND a.id = ?' : '';
        $params = [$userId];
        if ($accountId) $params[] = $accountId;
        
        $transactions = $this->db->fetchAll(
            "SELECT t.*, a.account_number, a.account_type 
             FROM transactions t 
             JOIN accounts a ON t.account_id = a.id 
             WHERE a.user_id = ? {$accountClause}
             ORDER BY t.created_at DESC 
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        
        $totalCount = $this->db->count(
            'transactions t JOIN accounts a ON t.account_id = a.id', 
            "a.user_id = ? {$accountClause}", 
            $params
        );
        
        return [
            'transactions' => $transactions,
            'pagination' => paginate($totalCount, $page, $perPage)
        ];
    }
    
    /**
     * Get transaction by ID
     */
    public function getTransactionById($transactionId, $userId = null) {
        $userClause = $userId ? 'AND a.user_id = ?' : '';
        $params = [$transactionId];
        if ($userId) $params[] = $userId;
        
        return $this->db->fetch(
            "SELECT t.*, a.account_number, a.account_type, u.email, p.full_name 
             FROM transactions t 
             JOIN accounts a ON t.account_id = a.id 
             JOIN users u ON a.user_id = u.id 
             JOIN profiles p ON u.id = p.user_id 
             WHERE t.id = ? {$userClause}",
            $params
        );
    }
    
    /**
     * Get account transaction summary
     */
    public function getAccountSummary($accountId, $days = 30) {
        $dateFrom = date('Y-m-d', strtotime("-{$days} days"));
        
        $summary = $this->db->fetch(
            "SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN transaction_type = 'deposit' THEN amount ELSE 0 END) as total_deposits,
                SUM(CASE WHEN transaction_type = 'withdrawal' THEN amount ELSE 0 END) as total_withdrawals,
                AVG(CASE WHEN transaction_type = 'deposit' THEN amount ELSE NULL END) as avg_deposit,
                AVG(CASE WHEN transaction_type = 'withdrawal' THEN amount ELSE NULL END) as avg_withdrawal
             FROM transactions 
             WHERE account_id = ? AND created_at >= ?",
            [$accountId, $dateFrom]
        );
        
        return $summary;
    }
    
    /**
     * Search transactions
     */
    public function searchTransactions($userId, $searchTerm, $page = 1) {
        $offset = ($page - 1) * RECORDS_PER_PAGE;
        $searchPattern = "%{$searchTerm}%";
        
        $transactions = $this->db->fetchAll(
            "SELECT t.*, a.account_number, a.account_type 
             FROM transactions t 
             JOIN accounts a ON t.account_id = a.id 
             WHERE a.user_id = ? AND (
                t.description LIKE ? OR 
                t.reference_number LIKE ? OR 
                t.recipient_name LIKE ?
             )
             ORDER BY t.created_at DESC 
             LIMIT " . RECORDS_PER_PAGE . " OFFSET {$offset}",
            [$userId, $searchPattern, $searchPattern, $searchPattern]
        );
        
        return $transactions;
    }
    
    /**
     * Get transactions by date range
     */
    public function getTransactionsByDateRange($accountId, $startDate, $endDate) {
        return $this->db->fetchAll(
            "SELECT * FROM transactions 
             WHERE account_id = ? AND DATE(created_at) BETWEEN ? AND ? 
             ORDER BY created_at DESC",
            [$accountId, $startDate, $endDate]
        );
    }
    
    /**
     * Admin: Get all transactions
     */
    public function getAllTransactions($page = 1, $perPage = ADMIN_RECORDS_PER_PAGE, $search = '') {
        $offset = ($page - 1) * $perPage;
        
        $searchClause = '';
        $params = [];
        
        if ($search) {
            $searchClause = "WHERE t.reference_number LIKE ? OR t.description LIKE ? OR p.full_name LIKE ?";
            $searchTerm = "%{$search}%";
            $params = [$searchTerm, $searchTerm, $searchTerm];
        }
        
        $transactions = $this->db->fetchAll(
            "SELECT t.*, a.account_number, a.account_type, u.email, p.full_name 
             FROM transactions t 
             JOIN accounts a ON t.account_id = a.id 
             JOIN users u ON a.user_id = u.id 
             JOIN profiles p ON u.id = p.user_id 
             {$searchClause}
             ORDER BY t.created_at DESC 
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        
        $totalCount = $this->db->count(
            'transactions t JOIN accounts a ON t.account_id = a.id JOIN users u ON a.user_id = u.id JOIN profiles p ON u.id = p.user_id', 
            $searchClause ? substr($searchClause, 6) : '1', 
            $params
        );
        
        return [
            'transactions' => $transactions,
            'pagination' => paginate($totalCount, $page, $perPage)
        ];
    }
    
    /**
     * Update transaction status
     */
    public function updateTransactionStatus($transactionId, $status) {
        try {
            $validStatuses = ['pending', 'completed', 'failed', 'cancelled'];
            if (!in_array($status, $validStatuses)) {
                throw new Exception('Invalid transaction status');
            }
            
            $this->db->update('transactions', ['status' => $status], 'id = ?', [$transactionId]);
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Delete transaction (admin only)
     */
    public function deleteTransaction($transactionId) {
        try {
            $this->db->beginTransaction();
            
            // Get transaction details
            $transaction = $this->getTransactionById($transactionId);
            if (!$transaction) {
                throw new Exception('Transaction not found');
            }
            
            // Reverse the transaction effect on account balance
            $account = $this->db->fetch("SELECT * FROM accounts WHERE id = ?", [$transaction['account_id']]);
            
            if ($transaction['transaction_type'] === 'deposit') {
                $newBalance = $account['balance'] - $transaction['amount'];
            } else {
                $newBalance = $account['balance'] + $transaction['amount'];
            }
            
            $this->db->update('accounts', ['balance' => $newBalance], 'id = ?', [$transaction['account_id']]);
            
            // Delete transaction
            $this->db->delete('transactions', 'id = ?', [$transactionId]);
            
            $this->db->commit();
            
            return ['success' => true];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    private function sendTransactionNotification($account, $transaction, $newBalance) {
        try {
            // Get user details
            $user = $this->db->fetch(
                "SELECT u.email, p.full_name 
                 FROM users u 
                 JOIN profiles p ON u.id = p.user_id 
                 WHERE u.id = ?", 
                [$account['user_id']]
            );
            
            if (!$user) return;
            
            $subject = "Transaction Alert - " . ($transaction['transaction_type'] === 'deposit' ? 'Deposit' : 'Withdrawal');
            
            $body = "
            <h2>Transaction Notification</h2>
            <p>Dear {$user['full_name']},</p>
            <p>A transaction has been processed on your account:</p>
            
            <table style='border-collapse: collapse; width: 100%;'>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Account:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>{$account['account_number']}</td>
                </tr>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Transaction Type:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>" . ucfirst($transaction['transaction_type']) . "</td>
                </tr>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Amount:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>" . formatCurrency($transaction['amount']) . "</td>
                </tr>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Description:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>{$transaction['description']}</td>
                </tr>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Reference:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>{$transaction['reference_number']}</td>
                </tr>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>New Balance:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>" . formatCurrency($newBalance) . "</td>
                </tr>
            </table>
            
            <p>If you did not authorize this transaction, please contact us immediately.</p>
            <p>Best regards,<br>AIBank Team</p>
            ";
            
            sendEmail($user['email'], $subject, $body);
            
        } catch (Exception $e) {
            logError("Failed to send transaction notification: " . $e->getMessage());
        }
    }
}
?>