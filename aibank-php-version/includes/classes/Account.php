<?php
/**
 * Account Management Class
 */

class Account {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance();
    }
    
    /**
     * Create new account
     */
    public function createAccount($userId, $accountType) {
        try {
            $accountNumber = generateAccountNumber($accountType);
            
            $accountData = [
                'user_id' => $userId,
                'account_number' => $accountNumber,
                'account_type' => $accountType,
                'balance' => 0.00,
                'status' => 'active'
            ];
            
            $accountId = $this->db->insert('accounts', $accountData);
            
            return ['success' => true, 'account_id' => $accountId, 'account_number' => $accountNumber];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Get user accounts
     */
    public function getUserAccounts($userId, $includeHidden = false) {
        $hiddenClause = $includeHidden ? '' : 'AND hidden = 0';
        
        return $this->db->fetchAll(
            "SELECT * FROM accounts WHERE user_id = ? {$hiddenClause} ORDER BY created_at DESC",
            [$userId]
        );
    }
    
    /**
     * Get account by ID
     */
    public function getAccountById($accountId, $userId = null) {
        $userClause = $userId ? 'AND user_id = ?' : '';
        $params = [$accountId];
        if ($userId) $params[] = $userId;
        
        return $this->db->fetch(
            "SELECT * FROM accounts WHERE id = ? {$userClause}",
            $params
        );
    }
    
    /**
     * Get account by number
     */
    public function getAccountByNumber($accountNumber) {
        return $this->db->fetch(
            "SELECT * FROM accounts WHERE account_number = ?",
            [$accountNumber]
        );
    }
    
    /**
     * Update account balance
     */
    public function updateBalance($accountId, $amount, $operation = 'add') {
        try {
            $this->db->beginTransaction();
            
            $account = $this->getAccountById($accountId);
            if (!$account) {
                throw new Exception('Account not found');
            }
            
            if ($account['status'] !== 'active') {
                throw new Exception('Account is not active');
            }
            
            $newBalance = $operation === 'add' 
                ? $account['balance'] + $amount 
                : $account['balance'] - $amount;
            
            if ($newBalance < 0 && $operation === 'subtract') {
                throw new Exception('Insufficient funds');
            }
            
            $this->db->update('accounts', ['balance' => $newBalance], 'id = ?', [$accountId]);
            
            $this->db->commit();
            return ['success' => true, 'new_balance' => $newBalance];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Get account balance
     */
    public function getBalance($accountId, $userId = null) {
        $account = $this->getAccountById($accountId, $userId);
        return $account ? $account['balance'] : null;
    }
    
    /**
     * Set account status
     */
    public function setAccountStatus($accountId, $status) {
        try {
            $validStatuses = ['active', 'inactive', 'frozen', 'closed'];
            if (!in_array($status, $validStatuses)) {
                throw new Exception('Invalid account status');
            }
            
            $this->db->update('accounts', ['status' => $status], 'id = ?', [$accountId]);
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Hide/Show account
     */
    public function toggleAccountVisibility($accountId, $hidden = true) {
        try {
            $this->db->update('accounts', ['hidden' => $hidden ? 1 : 0], 'id = ?', [$accountId]);
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Get account summary
     */
    public function getAccountSummary($userId) {
        $accounts = $this->getUserAccounts($userId);
        
        $summary = [
            'total_accounts' => count($accounts),
            'total_balance' => 0,
            'accounts_by_type' => [],
            'active_accounts' => 0
        ];
        
        foreach ($accounts as $account) {
            $summary['total_balance'] += $account['balance'];
            
            if (!isset($summary['accounts_by_type'][$account['account_type']])) {
                $summary['accounts_by_type'][$account['account_type']] = [
                    'count' => 0,
                    'total_balance' => 0
                ];
            }
            
            $summary['accounts_by_type'][$account['account_type']]['count']++;
            $summary['accounts_by_type'][$account['account_type']]['total_balance'] += $account['balance'];
            
            if ($account['status'] === 'active') {
                $summary['active_accounts']++;
            }
        }
        
        return $summary;
    }
    
    /**
     * Validate account ownership
     */
    public function validateAccountOwnership($accountId, $userId) {
        return $this->db->exists('accounts', 'id = ? AND user_id = ?', [$accountId, $userId]);
    }
    
    /**
     * Get all accounts (admin)
     */
    public function getAllAccounts($page = 1, $perPage = ADMIN_RECORDS_PER_PAGE, $search = '') {
        $offset = ($page - 1) * $perPage;
        
        $searchClause = '';
        $params = [];
        
        if ($search) {
            $searchClause = "WHERE a.account_number LIKE ? OR p.full_name LIKE ? OR u.email LIKE ?";
            $searchTerm = "%{$search}%";
            $params = [$searchTerm, $searchTerm, $searchTerm];
        }
        
        $accounts = $this->db->fetchAll(
            "SELECT a.*, u.email, p.full_name 
             FROM accounts a 
             LEFT JOIN users u ON a.user_id = u.id 
             LEFT JOIN profiles p ON u.id = p.user_id 
             {$searchClause}
             ORDER BY a.created_at DESC 
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        
        $totalCount = $this->db->count('accounts a LEFT JOIN users u ON a.user_id = u.id LEFT JOIN profiles p ON u.id = p.user_id', $searchClause ? substr($searchClause, 6) : '1', $params);
        
        return [
            'accounts' => $accounts,
            'pagination' => paginate($totalCount, $page, $perPage)
        ];
    }
    
    /**
     * Create admin transaction
     */
    public function createAdminTransaction($accountId, $transactionType, $amount, $description) {
        try {
            $this->db->beginTransaction();
            
            $account = $this->getAccountById($accountId);
            if (!$account) {
                throw new Exception('Account not found');
            }
            
            if ($account['status'] !== 'active') {
                throw new Exception('Account is not active');
            }
            
            // Check balance for debit transactions
            if ($transactionType === 'withdrawal' && $account['balance'] < $amount) {
                throw new Exception('Insufficient balance');
            }
            
            // Update account balance
            $operation = $transactionType === 'deposit' ? 'add' : 'subtract';
            $balanceResult = $this->updateBalance($accountId, $amount, $operation);
            
            if (!$balanceResult['success']) {
                throw new Exception($balanceResult['error']);
            }
            
            // Create transaction record
            $transactionData = [
                'account_id' => $accountId,
                'transaction_type' => $transactionType,
                'amount' => $amount,
                'description' => $description,
                'reference_number' => generateReferenceNumber($transactionType === 'deposit' ? 'CRE' : 'DBT'),
                'status' => 'completed'
            ];
            
            $transactionId = $this->db->insert('transactions', $transactionData);
            
            $this->db->commit();
            
            return ['success' => true, 'transaction_id' => $transactionId];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
}
?>