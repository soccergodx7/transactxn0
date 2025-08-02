<?php
/**
 * Transfer Management Class
 */

class Transfer {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance();
    }
    
    /**
     * Internal transfer between user's own accounts
     */
    public function internalTransfer($userId, $fromAccountId, $toAccountId, $amount, $description = '') {
        try {
            $this->db->beginTransaction();
            
            // Validate accounts belong to user
            $fromAccount = $this->db->fetch("SELECT * FROM accounts WHERE id = ? AND user_id = ?", [$fromAccountId, $userId]);
            $toAccount = $this->db->fetch("SELECT * FROM accounts WHERE id = ? AND user_id = ?", [$toAccountId, $userId]);
            
            if (!$fromAccount || !$toAccount) {
                throw new Exception('Invalid account selection');
            }
            
            if ($fromAccount['status'] !== 'active' || $toAccount['status'] !== 'active') {
                throw new Exception('One or more accounts are not active');
            }
            
            if ($fromAccount['balance'] < $amount) {
                throw new Exception('Insufficient funds in source account');
            }
            
            // Check transfer limits
            $this->checkTransferLimits($userId, $amount);
            
            // Create transfer record
            $transferData = [
                'from_account_id' => $fromAccountId,
                'to_account_id' => $toAccountId,
                'amount' => $amount,
                'description' => $description ?: 'Internal Transfer',
                'reference_number' => generateReferenceNumber('INT'),
                'status' => 'completed'
            ];
            
            $transferId = $this->db->insert('transfers', $transferData);
            
            // Update account balances
            $this->db->update('accounts', 
                ['balance' => $fromAccount['balance'] - $amount], 
                'id = ?', 
                [$fromAccountId]
            );
            
            $this->db->update('accounts', 
                ['balance' => $toAccount['balance'] + $amount], 
                'id = ?', 
                [$toAccountId]
            );
            
            // Create transaction records
            $this->createTransactionRecord($fromAccountId, 'withdrawal', $amount, 
                'Transfer to ' . $toAccount['account_number'], $transferData['reference_number']);
            
            $this->createTransactionRecord($toAccountId, 'deposit', $amount, 
                'Transfer from ' . $fromAccount['account_number'], $transferData['reference_number']);
            
            $this->db->commit();
            
            return ['success' => true, 'transfer_id' => $transferId, 'reference' => $transferData['reference_number']];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * External transfer to another bank account
     */
    public function externalTransfer($userId, $fromAccountId, $recipientAccount, $recipientName, $bankName, $amount, $description = '') {
        try {
            $this->db->beginTransaction();
            
            // Validate source account
            $fromAccount = $this->db->fetch("SELECT * FROM accounts WHERE id = ? AND user_id = ?", [$fromAccountId, $userId]);
            
            if (!$fromAccount || $fromAccount['status'] !== 'active') {
                throw new Exception('Invalid or inactive source account');
            }
            
            if ($fromAccount['balance'] < $amount) {
                throw new Exception('Insufficient funds');
            }
            
            // Check transfer limits
            $this->checkTransferLimits($userId, $amount);
            
            // Create transfer record
            $transferData = [
                'from_account_id' => $fromAccountId,
                'to_account_id' => null, // External transfer
                'amount' => $amount,
                'description' => $description ?: "External Transfer to {$recipientName}",
                'reference_number' => generateReferenceNumber('EXT'),
                'status' => 'completed' // External transfers are processed immediately for now
            ];
            
            $transferId = $this->db->insert('transfers', $transferData);
            
            // Update source account balance
            $this->db->update('accounts', 
                ['balance' => $fromAccount['balance'] - $amount], 
                'id = ?', 
                [$fromAccountId]
            );
            
            // Create transaction record
            $this->createTransactionRecord($fromAccountId, 'withdrawal', $amount, 
                "External Transfer to {$recipientName} ({$bankName})", 
                $transferData['reference_number'], $recipientName, $recipientAccount);
            
            // Send notification email
            $this->sendTransferNotification($userId, $transferData, 'external');
            
            $this->db->commit();
            
            return ['success' => true, 'transfer_id' => $transferId, 'reference' => $transferData['reference_number']];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * International transfer
     */
    public function internationalTransfer($userId, $fromAccountId, $recipientData, $amount, $description) {
        try {
            $this->db->beginTransaction();
            
            // Validate source account
            $fromAccount = $this->db->fetch("SELECT * FROM accounts WHERE id = ? AND user_id = ?", [$fromAccountId, $userId]);
            
            if (!$fromAccount || $fromAccount['status'] !== 'active') {
                throw new Exception('Invalid or inactive source account');
            }
            
            if ($fromAccount['balance'] < $amount) {
                throw new Exception('Insufficient funds');
            }
            
            // Check transfer limits
            $this->checkTransferLimits($userId, $amount);
            
            // Create foreign remittance record
            $remittanceData = [
                'user_id' => $userId,
                'from_account_id' => $fromAccountId,
                'amount' => $amount,
                'recipient_name' => $recipientData['name'],
                'recipient_address' => $recipientData['address'],
                'recipient_account_number' => $recipientData['account_number'],
                'bank_name' => $recipientData['bank_name'],
                'bank_address' => $recipientData['bank_address'],
                'swift_code' => $recipientData['swift_code'],
                'iban' => $recipientData['iban'] ?? null,
                'correspondent_bank' => $recipientData['correspondent_bank'] ?? null,
                'purpose_of_transfer' => $description,
                'priority' => $recipientData['priority'] ?? 'normal',
                'reference_number' => generateReferenceNumber('FR'),
                'status' => 'pending' // International transfers require admin approval
            ];
            
            $remittanceId = $this->db->insert('foreign_remittances', $remittanceData);
            
            // Debit the account (held pending approval)
            $this->db->update('accounts', 
                ['balance' => $fromAccount['balance'] - $amount], 
                'id = ?', 
                [$fromAccountId]
            );
            
            // Create pending transaction record
            $this->createTransactionRecord($fromAccountId, 'withdrawal', $amount, 
                "International Transfer to {$recipientData['name']} - Pending Approval", 
                $remittanceData['reference_number'], $recipientData['name'], $recipientData['account_number']);
            
            // Send notification email
            $this->sendTransferNotification($userId, $remittanceData, 'international');
            
            $this->db->commit();
            
            return ['success' => true, 'remittance_id' => $remittanceId, 'reference' => $remittanceData['reference_number']];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Get user transfer history
     */
    public function getUserTransfers($userId, $page = 1) {
        $offset = ($page - 1) * RECORDS_PER_PAGE;
        
        // Get internal transfers
        $transfers = $this->db->fetchAll(
            "SELECT t.*, 
                fa.account_number as from_account_number,
                ta.account_number as to_account_number,
                'internal' as transfer_type
             FROM transfers t 
             JOIN accounts fa ON t.from_account_id = fa.id 
             LEFT JOIN accounts ta ON t.to_account_id = ta.id 
             WHERE fa.user_id = ? OR ta.user_id = ?
             ORDER BY t.created_at DESC 
             LIMIT " . RECORDS_PER_PAGE . " OFFSET {$offset}",
            [$userId, $userId]
        );
        
        // Get international transfers
        $internationalTransfers = $this->db->fetchAll(
            "SELECT fr.*, a.account_number as from_account_number, 'international' as transfer_type,
                fr.created_at, fr.amount, fr.reference_number, fr.status, fr.recipient_name
             FROM foreign_remittances fr 
             JOIN accounts a ON fr.from_account_id = a.id 
             WHERE fr.user_id = ?
             ORDER BY fr.created_at DESC 
             LIMIT " . RECORDS_PER_PAGE . " OFFSET {$offset}",
            [$userId]
        );
        
        // Merge and sort transfers
        $allTransfers = array_merge($transfers, $internationalTransfers);
        usort($allTransfers, function($a, $b) {
            return strtotime($b['created_at']) - strtotime($a['created_at']);
        });
        
        return array_slice($allTransfers, 0, RECORDS_PER_PAGE);
    }
    
    /**
     * Admin: Approve international transfer
     */
    public function approveInternationalTransfer($remittanceId, $adminId, $action, $notes = '') {
        try {
            $this->db->beginTransaction();
            
            $remittance = $this->db->fetch("SELECT * FROM foreign_remittances WHERE id = ?", [$remittanceId]);
            
            if (!$remittance || $remittance['status'] !== 'pending') {
                throw new Exception('Invalid or already processed transfer');
            }
            
            $updateData = [
                'status' => $action, // 'approved' or 'rejected'
                'approved_by' => $adminId,
                'approved_at' => date('Y-m-d H:i:s'),
                'admin_notes' => $notes
            ];
            
            $this->db->update('foreign_remittances', $updateData, 'id = ?', [$remittanceId]);
            
            // Update transaction status
            $this->db->update('transactions', 
                ['status' => $action === 'approved' ? 'completed' : 'failed'], 
                'reference_number = ?', 
                [$remittance['reference_number']]
            );
            
            // If rejected, refund the amount
            if ($action === 'rejected') {
                $account = $this->db->fetch("SELECT * FROM accounts WHERE id = ?", [$remittance['from_account_id']]);
                $this->db->update('accounts', 
                    ['balance' => $account['balance'] + $remittance['amount']], 
                    'id = ?', 
                    [$remittance['from_account_id']]
                );
                
                // Create refund transaction
                $this->createTransactionRecord($remittance['from_account_id'], 'deposit', $remittance['amount'], 
                    "Refund for rejected international transfer - {$remittance['reference_number']}", 
                    generateReferenceNumber('REF'));
            }
            
            $this->db->commit();
            
            return ['success' => true];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    private function checkTransferLimits($userId, $amount) {
        // Check daily transfer limit
        $today = date('Y-m-d');
        $dailyTotal = $this->db->fetch(
            "SELECT COALESCE(SUM(amount), 0) as total 
             FROM transfers t 
             JOIN accounts a ON t.from_account_id = a.id 
             WHERE a.user_id = ? AND DATE(t.created_at) = ?",
            [$userId, $today]
        );
        
        if (($dailyTotal['total'] + $amount) > DAILY_TRANSFER_LIMIT) {
            throw new Exception('Daily transfer limit exceeded');
        }
        
        // Check single transfer limit
        if ($amount > MAX_TRANSFER_AMOUNT) {
            throw new Exception('Amount exceeds maximum transfer limit');
        }
        
        if ($amount < MIN_TRANSFER_AMOUNT) {
            throw new Exception('Amount below minimum transfer limit');
        }
    }
    
    private function createTransactionRecord($accountId, $type, $amount, $description, $reference, $recipientName = null, $recipientAccount = null) {
        $transactionData = [
            'account_id' => $accountId,
            'transaction_type' => $type,
            'amount' => $amount,
            'description' => $description,
            'reference_number' => $reference,
            'recipient_name' => $recipientName,
            'recipient_account' => $recipientAccount,
            'status' => 'completed'
        ];
        
        return $this->db->insert('transactions', $transactionData);
    }
    
    private function sendTransferNotification($userId, $transferData, $type) {
        try {
            $user = $this->db->fetch(
                "SELECT u.email, p.full_name 
                 FROM users u 
                 JOIN profiles p ON u.id = p.user_id 
                 WHERE u.id = ?", 
                [$userId]
            );
            
            if (!$user) return;
            
            $subject = "Transfer Confirmation - " . strtoupper($transferData['reference_number']);
            
            $body = "
            <h2>Transfer Confirmation</h2>
            <p>Dear {$user['full_name']},</p>
            <p>Your {$type} transfer has been processed:</p>
            
            <table style='border-collapse: collapse; width: 100%;'>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Reference Number:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>{$transferData['reference_number']}</td>
                </tr>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Amount:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>" . formatCurrency($transferData['amount']) . "</td>
                </tr>
                <tr>
                    <td style='border: 1px solid #ddd; padding: 8px;'><strong>Status:</strong></td>
                    <td style='border: 1px solid #ddd; padding: 8px;'>" . ucfirst($transferData['status']) . "</td>
                </tr>
            </table>
            
            <p>Thank you for using our services.</p>
            <p>Best regards,<br>AIBank Team</p>
            ";
            
            sendEmail($user['email'], $subject, $body);
            
        } catch (Exception $e) {
            logError("Failed to send transfer notification: " . $e->getMessage());
        }
    }
}
?>