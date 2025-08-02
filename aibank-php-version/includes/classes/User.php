<?php
/**
 * User Authentication and Management Class
 */

class User {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance();
    }
    
    /**
     * Register new user
     */
    public function register($email, $password, $fullName, $role = 'user') {
        try {
            $this->db->beginTransaction();
            
            // Check if email already exists
            if ($this->emailExists($email)) {
                throw new Exception('Email already registered');
            }
            
            // Validate password
            $passwordValidation = validatePassword($password);
            if ($passwordValidation !== true) {
                throw new Exception(implode(', ', $passwordValidation));
            }
            
            // Create user
            $userData = [
                'email' => $email,
                'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                'role' => $role,
                'verification_token' => generateRandomString()
            ];
            
            $userId = $this->db->insert('users', $userData);
            
            // Create profile
            $profileData = [
                'user_id' => $userId,
                'full_name' => $fullName
            ];
            
            $this->db->insert('profiles', $profileData);
            
            // Send verification email
            $this->sendVerificationEmail($email, $userData['verification_token'], $fullName);
            
            $this->db->commit();
            return ['success' => true, 'user_id' => $userId];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Login user
     */
    public function login($email, $password) {
        try {
            $user = $this->db->fetch(
                "SELECT u.*, p.full_name FROM users u 
                 LEFT JOIN profiles p ON u.id = p.user_id 
                 WHERE u.email = ?", 
                [$email]
            );
            
            if (!$user) {
                $this->recordLoginAttempt($email, false);
                throw new Exception('Invalid email or password');
            }
            
            // Check if account is locked
            if ($user['account_locked']) {
                throw new Exception('Account is locked. Please contact support.');
            }
            
            // Check login attempts
            if ($user['login_attempts'] >= MAX_LOGIN_ATTEMPTS) {
                $this->lockAccount($user['id']);
                throw new Exception('Account locked due to too many failed attempts');
            }
            
            // Verify password
            if (!password_verify($password, $user['password_hash'])) {
                $this->recordLoginAttempt($email, false, $user['id']);
                throw new Exception('Invalid email or password');
            }
            
            // Reset login attempts and update last login
            $this->db->update('users', 
                ['login_attempts' => 0, 'last_login' => date('Y-m-d H:i:s')],
                'id = ?',
                [$user['id']]
            );
            
            // Set session
            $this->setUserSession($user);
            $this->recordLoginAttempt($email, true, $user['id']);
            
            return ['success' => true, 'user' => $user];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Logout user
     */
    public function logout() {
        session_destroy();
        session_start();
        session_regenerate_id(true);
    }
    
    /**
     * Get user by ID
     */
    public function getUserById($userId) {
        return $this->db->fetch(
            "SELECT u.*, p.* FROM users u 
             LEFT JOIN profiles p ON u.id = p.user_id 
             WHERE u.id = ?", 
            [$userId]
        );
    }
    
    /**
     * Update user profile
     */
    public function updateProfile($userId, $data) {
        try {
            // Separate user and profile data
            $userFields = ['email'];
            $profileFields = ['full_name', 'middle_name', 'phone', 'date_of_birth', 
                            'street_address', 'apt_suite', 'city', 'state_region', 
                            'zip_code', 'country', 'avatar_url'];
            
            $userData = [];
            $profileData = [];
            
            foreach ($data as $key => $value) {
                if (in_array($key, $userFields)) {
                    $userData[$key] = $value;
                } elseif (in_array($key, $profileFields)) {
                    $profileData[$key] = $value;
                }
            }
            
            $this->db->beginTransaction();
            
            // Update user table
            if (!empty($userData)) {
                if (isset($userData['email'])) {
                    // Check if new email already exists
                    $existing = $this->db->fetch(
                        "SELECT id FROM users WHERE email = ? AND id != ?", 
                        [$userData['email'], $userId]
                    );
                    if ($existing) {
                        throw new Exception('Email already in use');
                    }
                }
                
                $this->db->update('users', $userData, 'id = ?', [$userId]);
            }
            
            // Update profile table
            if (!empty($profileData)) {
                $this->db->update('profiles', $profileData, 'user_id = ?', [$userId]);
            }
            
            $this->db->commit();
            return ['success' => true];
            
        } catch (Exception $e) {
            $this->db->rollback();
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Change password
     */
    public function changePassword($userId, $currentPassword, $newPassword) {
        try {
            $user = $this->db->fetch("SELECT password_hash FROM users WHERE id = ?", [$userId]);
            
            if (!password_verify($currentPassword, $user['password_hash'])) {
                throw new Exception('Current password is incorrect');
            }
            
            $passwordValidation = validatePassword($newPassword);
            if ($passwordValidation !== true) {
                throw new Exception(implode(', ', $passwordValidation));
            }
            
            $this->db->update('users', 
                ['password_hash' => password_hash($newPassword, PASSWORD_DEFAULT)],
                'id = ?',
                [$userId]
            );
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Request password reset
     */
    public function requestPasswordReset($email) {
        try {
            $user = $this->db->fetch("SELECT id, email FROM users WHERE email = ?", [$email]);
            
            if (!$user) {
                // Don't reveal if email exists
                return ['success' => true];
            }
            
            $resetToken = generateRandomString();
            $resetExpires = date('Y-m-d H:i:s', strtotime('+1 hour'));
            
            $this->db->update('users',
                ['reset_token' => $resetToken, 'reset_expires' => $resetExpires],
                'id = ?',
                [$user['id']]
            );
            
            $this->sendPasswordResetEmail($email, $resetToken);
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Reset password with token
     */
    public function resetPassword($token, $newPassword) {
        try {
            $user = $this->db->fetch(
                "SELECT id FROM users WHERE reset_token = ? AND reset_expires > NOW()",
                [$token]
            );
            
            if (!$user) {
                throw new Exception('Invalid or expired reset token');
            }
            
            $passwordValidation = validatePassword($newPassword);
            if ($passwordValidation !== true) {
                throw new Exception(implode(', ', $passwordValidation));
            }
            
            $this->db->update('users',
                [
                    'password_hash' => password_hash($newPassword, PASSWORD_DEFAULT),
                    'reset_token' => null,
                    'reset_expires' => null
                ],
                'id = ?',
                [$user['id']]
            );
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    /**
     * Verify email
     */
    public function verifyEmail($token) {
        try {
            $user = $this->db->fetch(
                "SELECT id FROM users WHERE verification_token = ?",
                [$token]
            );
            
            if (!$user) {
                throw new Exception('Invalid verification token');
            }
            
            $this->db->update('users',
                ['email_verified' => 1, 'verification_token' => null],
                'id = ?',
                [$user['id']]
            );
            
            return ['success' => true];
            
        } catch (Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
    
    private function emailExists($email) {
        return $this->db->exists('users', 'email = ?', [$email]);
    }
    
    private function recordLoginAttempt($email, $success, $userId = null) {
        if (!$success && $userId) {
            $this->db->query(
                "UPDATE users SET login_attempts = login_attempts + 1 WHERE id = ?",
                [$userId]
            );
        }
    }
    
    private function lockAccount($userId) {
        $this->db->update('users', ['account_locked' => 1], 'id = ?', [$userId]);
    }
    
    private function setUserSession($user) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['user_email'] = $user['email'];
        $_SESSION['user_role'] = $user['role'];
        $_SESSION['user_name'] = $user['full_name'];
    }
    
    private function sendVerificationEmail($email, $token, $name) {
        $subject = "Verify your email - AIBank";
        $verifyUrl = APP_URL . "/verify.php?token=" . $token;
        
        $body = "
        <h1>Welcome to AIBank</h1>
        <p>Dear {$name},</p>
        <p>Thank you for registering with AIBank. Please click the link below to verify your email address:</p>
        <p><a href='{$verifyUrl}'>Verify Email Address</a></p>
        <p>If you did not create this account, please ignore this email.</p>
        <p>Best regards,<br>AIBank Team</p>
        ";
        
        sendEmail($email, $subject, $body);
    }
    
    private function sendPasswordResetEmail($email, $token) {
        $subject = "Password Reset - AIBank";
        $resetUrl = APP_URL . "/reset-password.php?token=" . $token;
        
        $body = "
        <h1>Password Reset Request</h1>
        <p>You requested a password reset for your AIBank account.</p>
        <p>Click the link below to reset your password:</p>
        <p><a href='{$resetUrl}'>Reset Password</a></p>
        <p>This link will expire in 1 hour.</p>
        <p>If you did not request this reset, please ignore this email.</p>
        <p>Best regards,<br>AIBank Team</p>
        ";
        
        sendEmail($email, $subject, $body);
    }
}
?>