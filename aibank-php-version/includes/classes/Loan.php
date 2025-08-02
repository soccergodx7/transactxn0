<?php
/**
 * Loan Management Class
 */

class Loan {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance();
    }
    
    /**
     * Apply for a loan
     */
    public function applyForLoan($userId, $loanData) {
        try {
            $this->db->beginTransaction();
            
            // Validate user is allowed to apply for loans
            $profile = $this->db->fetch("SELECT loan_applications_allowed FROM profiles WHERE user_id = ?", [$userId]);
            if (!$profile || !$profile['loan_applications_allowed']) {
                throw new Exception('You are not eligible to apply for loans at this time.');
            }
            
            // Check for existing pending applications
            $existingApplication = $this->db->fetch(
                "SELECT id FROM loan_applications WHERE user_id = ? AND status = 'pending'",
                [$userId]
            );
            
            if ($existingApplication) {
                throw new Exception('You already have a pending loan application. Please wait for it to be processed.');
            }
            
            // Validate disbursement account belongs to user
            $account = $this->db->fetch(
                "SELECT * FROM accounts WHERE id = ? AND user_id = ? AND status = 'active'",
                [$loanData['disbursement_account_id'], $userId]
            );
            
            if (!$account) {
                throw new Exception('Invalid disbursement account selected.');
            }
            
            // Create loan application
            $applicationData = [
                'user_id' => $userId,
                'loan_type' => $loanData['loan_type'],
                'requested_amount' => $loanData['requested_amount'],
                'loan_term_months' => $loanData['loan_term_months'],
                'loan_purpose' => $loanData['loan_purpose'],
                'monthly_income' => $loanData['monthly_income'],
                'employment_status' => $loanData['employment_status'],
                'disbursement_account_id' => $loanData['disbursement_account_id'],
                'status' => 'pending'
            ];
            
            $applicationId = $this->db->insert('loan_applications', $applicationData);
            
            // Send notification to user
            $this->sendLoanApplicationNotification($userId, $applicationId, $loanData);
            
            $this->db->commit();
            
            return ['success' => true, 'application_id' => $applicationId];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Get user loan applications
     */
    public function getUserLoanApplications($userId) {
        return $this->db->fetchAll(
            "SELECT * FROM loan_applications WHERE user_id = ? ORDER BY created_at DESC",
            [$userId]
        );
    }
    
    /**
     * Get user loans
     */
    public function getUserLoans($userId) {
        return $this->db->fetchAll(
            "SELECT l.*, la.loan_purpose, a.account_number as disbursement_account
             FROM loans l
             LEFT JOIN loan_applications la ON l.application_id = la.id
             LEFT JOIN accounts a ON la.disbursement_account_id = a.id
             WHERE l.user_id = ? 
             ORDER BY l.created_at DESC",
            [$userId]
        );
    }
    
    /**
     * Get loan by ID
     */
    public function getLoanById($loanId, $userId = null) {
        $userClause = $userId ? 'AND l.user_id = ?' : '';
        $params = [$loanId];
        if ($userId) $params[] = $userId;
        
        return $this->db->fetch(
            "SELECT l.*, la.loan_purpose, u.email, p.full_name 
             FROM loans l
             LEFT JOIN loan_applications la ON l.application_id = la.id
             JOIN users u ON l.user_id = u.id
             JOIN profiles p ON u.id = p.user_id
             WHERE l.id = ? {$userClause}",
            $params
        );
    }
    
    /**
     * Get loan payments
     */
    public function getLoanPayments($loanId, $userId = null) {
        $userClause = $userId ? 'AND l.user_id = ?' : '';
        $params = [$loanId];
        if ($userId) $params[] = $userId;
        
        return $this->db->fetchAll(
            "SELECT lp.* FROM loan_payments lp
             JOIN loans l ON lp.loan_id = l.id
             WHERE lp.loan_id = ? {$userClause}
             ORDER BY lp.due_date ASC",
            $params
        );
    }
    
    /**
     * Calculate loan payment schedule
     */
    public function calculatePaymentSchedule($principal, $annualRate, $termMonths) {
        $monthlyRate = $annualRate / 100 / 12;
        $monthlyPayment = $principal * ($monthlyRate * pow(1 + $monthlyRate, $termMonths)) / (pow(1 + $monthlyRate, $termMonths) - 1);
        
        $schedule = [];
        $remainingBalance = $principal;
        
        for ($i = 1; $i <= $termMonths; $i++) {
            $interestPayment = $remainingBalance * $monthlyRate;
            $principalPayment = $monthlyPayment - $interestPayment;
            $remainingBalance -= $principalPayment;
            
            // Adjust last payment to account for rounding
            if ($i === $termMonths) {
                $principalPayment += $remainingBalance;
                $remainingBalance = 0;
                $monthlyPayment = $principalPayment + $interestPayment;
            }
            
            $schedule[] = [
                'payment_number' => $i,
                'payment_amount' => round($monthlyPayment, 2),
                'principal_amount' => round($principalPayment, 2),
                'interest_amount' => round($interestPayment, 2),
                'remaining_balance' => round($remainingBalance, 2)
            ];
        }
        
        return $schedule;
    }
    
    /**
     * Admin: Get all loan applications
     */
    public function getAllLoanApplications($page = 1, $perPage = ADMIN_RECORDS_PER_PAGE, $status = '') {
        $offset = ($page - 1) * $perPage;
        
        $statusClause = $status ? 'WHERE la.status = ?' : '';
        $params = $status ? [$status] : [];
        
        $applications = $this->db->fetchAll(
            "SELECT la.*, u.email, p.full_name, a.account_number as disbursement_account
             FROM loan_applications la
             JOIN users u ON la.user_id = u.id
             JOIN profiles p ON u.id = p.user_id
             LEFT JOIN accounts a ON la.disbursement_account_id = a.id
             {$statusClause}
             ORDER BY la.created_at DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        
        $totalCount = $this->db->count('loan_applications la', $statusClause ? 'la.status = ?' : '1', $params);
        
        return [
            'applications' => $applications,
            'pagination' => paginate($totalCount, $page, $perPage)
        ];
    }
    
    /**
     * Admin: Approve loan application
     */
    public function approveLoanApplication($applicationId, $adminId, $notes = '') {
        try {
            $this->db->beginTransaction();
            
            // Get application details
            $application = $this->db->fetch("SELECT * FROM loan_applications WHERE id = ? AND status = 'pending'", [$applicationId]);
            
            if (!$application) {
                throw new Exception('Application not found or already processed');
            }
            
            // Update application status
            $this->db->update('loan_applications', [
                'status' => 'approved',
                'reviewed_by' => $adminId,
                'reviewed_at' => date('Y-m-d H:i:s'),
                'admin_notes' => $notes
            ], 'id = ?', [$applicationId]);
            
            // Create loan record
            $interestRate = $this->getInterestRateByType($application['loan_type']);
            $monthlyPayment = $this->calculateMonthlyPayment(
                $application['requested_amount'], 
                $interestRate, 
                $application['loan_term_months']
            );
            
            $loanData = [
                'user_id' => $application['user_id'],
                'application_id' => $applicationId,
                'loan_type' => $application['loan_type'],
                'principal_amount' => $application['requested_amount'],
                'interest_rate' => $interestRate,
                'term_months' => $application['loan_term_months'],
                'monthly_payment' => $monthlyPayment,
                'remaining_balance' => $application['requested_amount'],
                'disbursement_date' => date('Y-m-d H:i:s'),
                'maturity_date' => date('Y-m-d H:i:s', strtotime("+{$application['loan_term_months']} months")),
                'status' => 'active'
            ];
            
            $loanId = $this->db->insert('loans', $loanData);
            
            // Disburse funds to account
            $account = $this->db->fetch("SELECT * FROM accounts WHERE id = ?", [$application['disbursement_account_id']]);
            $this->db->update('accounts', [
                'balance' => $account['balance'] + $application['requested_amount']
            ], 'id = ?', [$application['disbursement_account_id']]);
            
            // Create disbursement transaction
            $transactionData = [
                'account_id' => $application['disbursement_account_id'],
                'transaction_type' => 'deposit',
                'amount' => $application['requested_amount'],
                'description' => "Loan Disbursement - {$application['loan_type']} loan",
                'reference_number' => generateReferenceNumber('LOAN'),
                'status' => 'completed'
            ];
            
            $this->db->insert('transactions', $transactionData);
            
            // Generate payment schedule
            $this->generatePaymentSchedule($loanId, $loanData);
            
            // Send approval notification
            $this->sendLoanApprovalNotification($application['user_id'], $loanId, $application);
            
            $this->db->commit();
            
            return ['success' => true, 'loan_id' => $loanId];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Admin: Reject loan application
     */
    public function rejectLoanApplication($applicationId, $adminId, $notes) {
        try {
            $application = $this->db->fetch("SELECT * FROM loan_applications WHERE id = ? AND status = 'pending'", [$applicationId]);
            
            if (!$application) {
                throw new Exception('Application not found or already processed');
            }
            
            $this->db->update('loan_applications', [
                'status' => 'rejected',
                'reviewed_by' => $adminId,
                'reviewed_at' => date('Y-m-d H:i:s'),
                'admin_notes' => $notes
            ], 'id = ?', [$applicationId]);
            
            // Send rejection notification
            $this->sendLoanRejectionNotification($application['user_id'], $application, $notes);
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    private function getInterestRateByType($loanType) {
        $rates = [
            'personal' => 8.5,
            'auto' => 6.5,
            'home' => 4.5,
            'business' => 7.5
        ];
        
        return $rates[$loanType] ?? 8.5;
    }
    
    private function calculateMonthlyPayment($principal, $annualRate, $termMonths) {
        $monthlyRate = $annualRate / 100 / 12;
        return $principal * ($monthlyRate * pow(1 + $monthlyRate, $termMonths)) / (pow(1 + $monthlyRate, $termMonths) - 1);
    }
    
    private function generatePaymentSchedule($loanId, $loanData) {
        $schedule = $this->calculatePaymentSchedule(
            $loanData['principal_amount'],
            $loanData['interest_rate'],
            $loanData['term_months']
        );
        
        $disbursementDate = new DateTime($loanData['disbursement_date']);
        
        foreach ($schedule as $payment) {
            $dueDate = clone $disbursementDate;
            $dueDate->add(new DateInterval('P' . $payment['payment_number'] . 'M'));
            
            $paymentData = [
                'loan_id' => $loanId,
                'payment_amount' => $payment['payment_amount'],
                'principal_amount' => $payment['principal_amount'],
                'interest_amount' => $payment['interest_amount'],
                'remaining_balance' => $payment['remaining_balance'],
                'due_date' => $dueDate->format('Y-m-d H:i:s'),
                'status' => 'pending'
            ];
            
            $this->db->insert('loan_payments', $paymentData);
        }
    }
    
    private function sendLoanApplicationNotification($userId, $applicationId, $loanData) {
        $user = $this->db->fetch(
            "SELECT u.email, p.full_name FROM users u JOIN profiles p ON u.id = p.user_id WHERE u.id = ?",
            [$userId]
        );
        
        if (!$user) return;
        
        $subject = "Loan Application Received - AIBank";
        $body = "
        <h2>Loan Application Confirmation</h2>
        <p>Dear {$user['full_name']},</p>
        <p>We have received your loan application with the following details:</p>
        
        <table style='border-collapse: collapse; width: 100%;'>
            <tr>
                <td style='border: 1px solid #ddd; padding: 8px;'><strong>Loan Type:</strong></td>
                <td style='border: 1px solid #ddd; padding: 8px;'>" . ucfirst($loanData['loan_type']) . "</td>
            </tr>
            <tr>
                <td style='border: 1px solid #ddd; padding: 8px;'><strong>Amount:</strong></td>
                <td style='border: 1px solid #ddd; padding: 8px;'>" . formatCurrency($loanData['requested_amount']) . "</td>
            </tr>
            <tr>
                <td style='border: 1px solid #ddd; padding: 8px;'><strong>Term:</strong></td>
                <td style='border: 1px solid #ddd; padding: 8px;'>{$loanData['loan_term_months']} months</td>
            </tr>
        </table>
        
        <p>Your application is being reviewed and you will be notified of the decision within 3-5 business days.</p>
        <p>Best regards,<br>AIBank Loan Department</p>
        ";
        
        sendEmail($user['email'], $subject, $body);
    }
    
    private function sendLoanApprovalNotification($userId, $loanId, $application) {
        $user = $this->db->fetch(
            "SELECT u.email, p.full_name FROM users u JOIN profiles p ON u.id = p.user_id WHERE u.id = ?",
            [$userId]
        );
        
        if (!$user) return;
        
        $subject = "Loan Approved - AIBank";
        $body = "
        <h2>Loan Approval Notification</h2>
        <p>Dear {$user['full_name']},</p>
        <p>Congratulations! Your loan application has been approved.</p>
        
        <p>The funds have been disbursed to your designated account. You can view your loan details and payment schedule in your online banking dashboard.</p>
        
        <p>Best regards,<br>AIBank Loan Department</p>
        ";
        
        sendEmail($user['email'], $subject, $body);
    }
    
    private function sendLoanRejectionNotification($userId, $application, $notes) {
        $user = $this->db->fetch(
            "SELECT u.email, p.full_name FROM users u JOIN profiles p ON u.id = p.user_id WHERE u.id = ?",
            [$userId]
        );
        
        if (!$user) return;
        
        $subject = "Loan Application Update - AIBank";
        $body = "
        <h2>Loan Application Update</h2>
        <p>Dear {$user['full_name']},</p>
        <p>We regret to inform you that your loan application has not been approved at this time.</p>
        
        " . ($notes ? "<p><strong>Reason:</strong> " . htmlspecialchars($notes) . "</p>" : "") . "
        
        <p>You may reapply after 30 days or contact our loan department for more information.</p>
        
        <p>Best regards,<br>AIBank Loan Department</p>
        ";
        
        sendEmail($user['email'], $subject, $body);
    }
}
?>