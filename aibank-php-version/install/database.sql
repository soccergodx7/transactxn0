-- AIBank PHP Version - MariaDB 10.6.22 Compatible Database Schema
-- Complete banking system with all features

-- Website Settings Table
CREATE TABLE `website_settings` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `bank_name` VARCHAR(255) NOT NULL DEFAULT 'StarBank',
    `bank_address` TEXT NOT NULL DEFAULT '123 Main Street, Cityville, ST 12345',
    `bank_phone` VARCHAR(50) NOT NULL DEFAULT '(555) 123-4567',
    `contact_email` VARCHAR(255) NOT NULL DEFAULT 'info@starbank.com',
    `logo_url` VARCHAR(500) NULL,
    `favicon_url` VARCHAR(500) NULL,
    `email_alerts_enabled` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Users Table (Authentication)
CREATE TABLE `users` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `email` VARCHAR(255) UNIQUE NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    `email_verified` BOOLEAN DEFAULT FALSE,
    `verification_token` VARCHAR(100) NULL,
    `reset_token` VARCHAR(100) NULL,
    `reset_expires` TIMESTAMP NULL,
    `account_locked` BOOLEAN DEFAULT FALSE,
    `login_attempts` INT DEFAULT 0,
    `last_login` TIMESTAMP NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_email` (`email`),
    INDEX `idx_uuid` (`uuid`)
);

-- User Profiles Table
CREATE TABLE `profiles` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `user_id` INT NOT NULL,
    `full_name` VARCHAR(255) NOT NULL,
    `middle_name` VARCHAR(100) NULL,
    `phone` VARCHAR(20) NULL,
    `date_of_birth` DATE NULL,
    `street_address` VARCHAR(255) NULL,
    `apt_suite` VARCHAR(50) NULL,
    `city` VARCHAR(100) NULL,
    `state_region` VARCHAR(100) NULL,
    `zip_code` VARCHAR(20) NULL,
    `country` VARCHAR(100) NULL,
    `avatar_url` VARCHAR(500) NULL,
    `currency` VARCHAR(10) DEFAULT 'USD',
    `loan_applications_allowed` BOOLEAN DEFAULT TRUE,
    `transfer_code_1_enabled` BOOLEAN DEFAULT FALSE,
    `transfer_code_1_name` VARCHAR(100) NULL,
    `transfer_code_1_value` VARCHAR(255) NULL,
    `transfer_code_2_enabled` BOOLEAN DEFAULT FALSE,
    `transfer_code_2_name` VARCHAR(100) NULL,
    `transfer_code_2_value` VARCHAR(255) NULL,
    `transfer_code_3_enabled` BOOLEAN DEFAULT FALSE,
    `transfer_code_3_name` VARCHAR(100) NULL,
    `transfer_code_3_value` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_user_id` (`user_id`)
);

-- Accounts Table
CREATE TABLE `accounts` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `account_number` VARCHAR(50) UNIQUE NOT NULL,
    `account_type` ENUM('checking', 'savings', 'premium checking', 'premium savings', 'high yield savings', 'trust account', 'escrow account', 'investment account', 'business account') NOT NULL,
    `balance` DECIMAL(15,2) DEFAULT 0.00,
    `status` ENUM('active', 'inactive', 'frozen', 'closed') DEFAULT 'active',
    `hidden` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_account_number` (`account_number`)
);

-- Transactions Table
CREATE TABLE `transactions` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `account_id` INT NOT NULL,
    `transaction_type` ENUM('deposit', 'withdrawal', 'transfer') NOT NULL,
    `amount` DECIMAL(15,2) NOT NULL,
    `description` TEXT,
    `reference_number` VARCHAR(50) UNIQUE,
    `recipient_name` VARCHAR(255) NULL,
    `recipient_account` VARCHAR(50) NULL,
    `status` ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'completed',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE,
    INDEX `idx_account_id` (`account_id`),
    INDEX `idx_reference_number` (`reference_number`),
    INDEX `idx_created_at` (`created_at`)
);

-- Transfers Table
CREATE TABLE `transfers` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `from_account_id` INT NOT NULL,
    `to_account_id` INT NULL,
    `amount` DECIMAL(15,2) NOT NULL,
    `description` TEXT,
    `reference_number` VARCHAR(50) UNIQUE,
    `status` ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`from_account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`to_account_id`) REFERENCES `accounts`(`id`) ON DELETE SET NULL,
    INDEX `idx_from_account` (`from_account_id`),
    INDEX `idx_to_account` (`to_account_id`)
);

-- Foreign Remittances Table
CREATE TABLE `foreign_remittances` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `from_account_id` INT NOT NULL,
    `amount` DECIMAL(15,2) NOT NULL,
    `recipient_name` VARCHAR(255) NOT NULL,
    `recipient_address` TEXT NOT NULL,
    `recipient_account_number` VARCHAR(100) NOT NULL,
    `bank_name` VARCHAR(255) NOT NULL,
    `bank_address` TEXT NOT NULL,
    `swift_code` VARCHAR(20) NOT NULL,
    `iban` VARCHAR(50) NULL,
    `correspondent_bank` VARCHAR(255) NULL,
    `purpose_of_transfer` TEXT NOT NULL,
    `priority` ENUM('normal', 'urgent') DEFAULT 'normal',
    `reference_number` VARCHAR(50) UNIQUE,
    `status` ENUM('pending', 'approved', 'rejected', 'completed') DEFAULT 'pending',
    `approved_by` INT NULL,
    `approved_at` TIMESTAMP NULL,
    `admin_notes` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`from_account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_status` (`status`)
);

-- Loan Applications Table
CREATE TABLE `loan_applications` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `loan_type` ENUM('personal', 'home', 'auto', 'business') NOT NULL,
    `requested_amount` DECIMAL(15,2) NOT NULL,
    `loan_term_months` INT DEFAULT 12,
    `loan_purpose` TEXT,
    `monthly_income` DECIMAL(15,2),
    `employment_status` VARCHAR(100),
    `disbursement_account_id` INT,
    `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    `reviewed_by` INT NULL,
    `reviewed_at` TIMESTAMP NULL,
    `admin_notes` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`disbursement_account_id`) REFERENCES `accounts`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_status` (`status`)
);

-- Loans Table
CREATE TABLE `loans` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `application_id` INT NULL,
    `loan_type` VARCHAR(50) NOT NULL,
    `principal_amount` DECIMAL(15,2) NOT NULL,
    `interest_rate` DECIMAL(5,2) NOT NULL,
    `term_months` INT NOT NULL,
    `monthly_payment` DECIMAL(15,2) NOT NULL,
    `remaining_balance` DECIMAL(15,2) NOT NULL,
    `disbursement_date` TIMESTAMP NULL,
    `maturity_date` TIMESTAMP NULL,
    `status` ENUM('active', 'completed', 'defaulted', 'cancelled') DEFAULT 'active',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`application_id`) REFERENCES `loan_applications`(`id`) ON DELETE SET NULL,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_status` (`status`)
);

-- Loan Payments Table
CREATE TABLE `loan_payments` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `loan_id` INT NOT NULL,
    `payment_amount` DECIMAL(15,2) NOT NULL,
    `principal_amount` DECIMAL(15,2) NOT NULL,
    `interest_amount` DECIMAL(15,2) NOT NULL,
    `remaining_balance` DECIMAL(15,2) NOT NULL,
    `due_date` TIMESTAMP,
    `payment_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `payment_method` VARCHAR(50),
    `reference_number` VARCHAR(50),
    `status` ENUM('pending', 'completed', 'failed', 'overdue') DEFAULT 'completed',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`loan_id`) REFERENCES `loans`(`id`) ON DELETE CASCADE,
    INDEX `idx_loan_id` (`loan_id`),
    INDEX `idx_due_date` (`due_date`)
);

-- KYC Documents Table
CREATE TABLE `kyc_documents` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `document_type` ENUM('passport', 'drivers_license', 'national_id', 'utility_bill', 'bank_statement') NOT NULL,
    `document_url` VARCHAR(500),
    `verification_status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    `admin_notes` TEXT NULL,
    `uploaded_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `reviewed_at` TIMESTAMP NULL,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_status` (`verification_status`)
);

-- Support Tickets Table
CREATE TABLE `support_tickets` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `subject` VARCHAR(255) NOT NULL,
    `message` TEXT NOT NULL,
    `priority` ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    `status` ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
    `admin_response` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_status` (`status`)
);

-- Support Ticket Messages Table
CREATE TABLE `support_ticket_messages` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `ticket_id` INT NOT NULL,
    `sender_id` INT NOT NULL,
    `message` TEXT NOT NULL,
    `is_admin_message` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_ticket_id` (`ticket_id`)
);

-- Notifications Table
CREATE TABLE `notifications` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `message` TEXT NOT NULL,
    `type` ENUM('info', 'success', 'warning', 'error', 'transaction', 'support') DEFAULT 'info',
    `read_status` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_read_status` (`read_status`)
);

-- Check Deposits Table
CREATE TABLE `check_deposits` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `account_id` INT NOT NULL,
    `amount` DECIMAL(15,2) NOT NULL,
    `front_image_url` VARCHAR(500),
    `back_image_url` VARCHAR(500),
    `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    `processed_by` INT NULL,
    `processed_at` TIMESTAMP NULL,
    `admin_notes` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`processed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_status` (`status`)
);

-- Crypto Deposits Table
CREATE TABLE `crypto_deposits` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `account_id` INT NOT NULL,
    `crypto_type` ENUM('bitcoin', 'ethereum', 'litecoin', 'usdt') NOT NULL,
    `amount` DECIMAL(15,2) NOT NULL,
    `wallet_address_used` VARCHAR(255) NOT NULL,
    `transaction_hash` VARCHAR(255),
    `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    `processed_by` INT NULL,
    `processed_at` TIMESTAMP NULL,
    `admin_notes` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`processed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_status` (`status`)
);

-- Account Statements Table
CREATE TABLE `account_statements` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `account_id` INT NOT NULL,
    `statement_period_start` DATE NOT NULL,
    `statement_period_end` DATE NOT NULL,
    `opening_balance` DECIMAL(15,2) DEFAULT 0.00,
    `closing_balance` DECIMAL(15,2) DEFAULT 0.00,
    `total_deposits` DECIMAL(15,2) DEFAULT 0.00,
    `total_withdrawals` DECIMAL(15,2) DEFAULT 0.00,
    `transaction_count` INT DEFAULT 0,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE,
    UNIQUE KEY `unique_statement` (`account_id`, `statement_period_start`),
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_account_id` (`account_id`)
);

-- Email Templates Table (using LONGTEXT instead of JSON for MariaDB compatibility)
CREATE TABLE `email_templates` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `template_name` VARCHAR(100) UNIQUE NOT NULL,
    `subject_template` VARCHAR(255) NOT NULL,
    `html_template` TEXT NOT NULL,
    `template_variables` LONGTEXT,
    `is_active` BOOLEAN DEFAULT TRUE,
    `created_by` INT NULL,
    `updated_by` INT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_template_name` (`template_name`)
);

-- Next of Kin Table
CREATE TABLE `next_of_kin` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `user_id` INT NOT NULL,
    `full_name` VARCHAR(255) NOT NULL,
    `relationship` VARCHAR(100),
    `email` VARCHAR(255),
    `phone_number` VARCHAR(20),
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_user_id` (`user_id`)
);

-- Audit Log Table (using LONGTEXT instead of JSON for MariaDB compatibility)
CREATE TABLE `audit_log` (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `uuid` VARCHAR(36) UNIQUE NOT NULL,
    `table_name` VARCHAR(100) NOT NULL,
    `action` ENUM('insert', 'update', 'delete') NOT NULL,
    `user_id` INT NULL,
    `performed_by` INT NULL,
    `old_values` LONGTEXT NULL,
    `new_values` LONGTEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`performed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_table_name` (`table_name`),
    INDEX `idx_created_at` (`created_at`)
);

-- Insert default website settings
INSERT INTO `website_settings` (`bank_name`, `bank_address`, `bank_phone`, `contact_email`) 
VALUES ('StarBank', '123 Main Street, Cityville, ST 12345', '(555) 123-4567', 'info@starbank.com');

-- Insert default email templates
INSERT INTO `email_templates` (`uuid`, `template_name`, `subject_template`, `html_template`, `template_variables`) VALUES
(UUID(), 'welcome', 'Welcome to {{bank_name}}', '<h1>Welcome to {{bank_name}}</h1><p>Dear {{user_name}},</p><p>Thank you for joining {{bank_name}}. Your account has been successfully created.</p>', '["bank_name", "user_name"]'),
(UUID(), 'password_reset', 'Password Reset Request - {{bank_name}}', '<h1>Password Reset</h1><p>Dear {{user_name}},</p><p>Click the link below to reset your password:</p><p><a href="{{reset_link}}">Reset Password</a></p>', '["bank_name", "user_name", "reset_link"]'),
(UUID(), 'transaction_alert', 'Transaction Alert - {{bank_name}}', '<h1>Transaction Alert</h1><p>Dear {{user_name}},</p><p>A {{transaction_type}} of {{amount}} has been processed on your account.</p><p>Balance: {{balance}}</p>', '["bank_name", "user_name", "transaction_type", "amount", "balance"]'),
(UUID(), 'loan_approval', 'Loan Approved - {{bank_name}}', '<h1>Loan Approved</h1><p>Dear {{user_name}},</p><p>Your loan application for {{amount}} has been approved.</p>', '["bank_name", "user_name", "amount"]');

-- UUID Generation triggers for MariaDB 10.6.22
CREATE TRIGGER users_uuid_trigger 
BEFORE INSERT ON users 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER accounts_uuid_trigger 
BEFORE INSERT ON accounts 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER transactions_uuid_trigger 
BEFORE INSERT ON transactions 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER transfers_uuid_trigger 
BEFORE INSERT ON transfers 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER foreign_remittances_uuid_trigger 
BEFORE INSERT ON foreign_remittances 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER loan_applications_uuid_trigger 
BEFORE INSERT ON loan_applications 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER loans_uuid_trigger 
BEFORE INSERT ON loans 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER loan_payments_uuid_trigger 
BEFORE INSERT ON loan_payments 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER kyc_documents_uuid_trigger 
BEFORE INSERT ON kyc_documents 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER support_tickets_uuid_trigger 
BEFORE INSERT ON support_tickets 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER support_ticket_messages_uuid_trigger 
BEFORE INSERT ON support_ticket_messages 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER notifications_uuid_trigger 
BEFORE INSERT ON notifications 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER check_deposits_uuid_trigger 
BEFORE INSERT ON check_deposits 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER crypto_deposits_uuid_trigger 
BEFORE INSERT ON crypto_deposits 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER account_statements_uuid_trigger 
BEFORE INSERT ON account_statements 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER email_templates_uuid_trigger 
BEFORE INSERT ON email_templates 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER next_of_kin_uuid_trigger 
BEFORE INSERT ON next_of_kin 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;

CREATE TRIGGER audit_log_uuid_trigger 
BEFORE INSERT ON audit_log 
FOR EACH ROW 
BEGIN 
    IF NEW.uuid IS NULL OR NEW.uuid = '' THEN 
        SET NEW.uuid = UUID(); 
    END IF; 
END;