# AIBank PHP Installation Guide

## Overview
AIBank PHP is a complete banking management system built with PHP, MySQL, and modern web technologies. This guide will walk you through the installation process.

## System Requirements

### Server Requirements
- **PHP**: Version 7.4 or higher
- **MySQL**: Version 5.7 or higher (or MariaDB 10.2+)
- **Web Server**: Apache 2.4+ or Nginx 1.16+
- **SSL Certificate**: Recommended for production

### PHP Extensions Required
- PDO MySQL
- GD (for image processing)
- JSON
- OpenSSL
- Mail function enabled
- Mod_rewrite (for Apache)

### Server Permissions
- Write permissions on `uploads/` directory
- Write permissions on `logs/` directory
- Write permissions on `config/` directory (during installation)

## Installation Methods

### Method 1: Automated Web Installer (Recommended)

1. **Upload Files**
   ```bash
   # Upload all files to your web server root directory
   # or subdirectory (e.g., /public_html/aibank-php-version/)
   ```

2. **Set Directory Permissions**
   ```bash
   chmod 755 uploads/
   chmod 755 logs/
   chmod 755 config/
   ```

3. **Run Web Installer**
   - Navigate to: `https://yourdomain.com/aibank-php-version/install/`
   - Follow the step-by-step installation wizard
   - The installer will:
     - Check system requirements
     - Configure database connection
     - Create database tables
     - Set up admin account
     - Configure security settings

4. **Complete Installation**
   - Delete the `install/` directory for security
   - Configure SSL certificate
   - Set up regular backups

### Method 2: Manual Installation

1. **Database Setup**
   ```sql
   # Create database
   CREATE DATABASE aibank_php CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   
   # Import database schema
   mysql -u username -p aibank_php < install/database.sql
   ```

2. **Configuration**
   ```bash
   # Copy config template
   cp config/database.php.example config/database.php
   
   # Edit database credentials
   nano config/database.php
   ```

3. **Set Permissions**
   ```bash
   chmod 755 uploads/ logs/
   chmod 644 config/database.php
   ```

4. **Create Admin User**
   ```php
   # Use the provided admin creation script
   php scripts/create_admin.php
   ```

## Configuration

### Database Configuration
Edit `config/database.php`:
```php
$host = 'localhost';
$port = '3306';
$database = 'aibank_php';
$username = 'your_db_user';
$password = 'your_db_password';
```

### Email Configuration
Edit `config/settings.php`:
```php
define('SMTP_HOST', 'your.smtp.server');
define('SMTP_PORT', 587);
define('SMTP_USERNAME', 'your_email@domain.com');
define('SMTP_PASSWORD', 'your_email_password');
```

### Security Configuration
```php
# Update in config/settings.php
define('APP_URL', 'https://yourdomain.com');
define('SESSION_LIFETIME', 3600);
define('MAX_LOGIN_ATTEMPTS', 5);
```

## Post-Installation Setup

### 1. SSL Configuration
```apache
# Add to .htaccess for Apache
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

### 2. Security Headers
```apache
# Add security headers
Header always set X-Content-Type-Options nosniff
Header always set X-Frame-Options DENY
Header always set X-XSS-Protection "1; mode=block"
Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
```

### 3. File Upload Security
```php
# Verify upload directory is protected
# uploads/.htaccess should contain:
Options -ExecCGI
AddHandler cgi-script .php .pl .py .jsp .asp .sh .cgi
```

### 4. Regular Backups
```bash
# Create backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mysqldump -u username -p aibank_php > backup_$DATE.sql
tar -czf backup_$DATE.tar.gz backup_$DATE.sql uploads/
```

## Default Accounts

### Admin Account
- Created during installation
- Full system access
- Can manage all users and settings

### Test User Account
- Email: user@example.com
- Password: TestUser123!
- Limited to user functions

## Directory Structure
```
aibank-php-version/
├── install/               # Installation files (delete after install)
├── config/               # Configuration files
├── includes/             # Core PHP classes and functions
├── assets/              # CSS, JS, images
├── user/                # User dashboard pages
├── admin/               # Admin panel pages
├── api/                 # REST API endpoints
├── uploads/             # File uploads
├── logs/                # System logs
├── documentation/       # Documentation files
└── index.php            # Main entry point
```

## Troubleshooting

### Common Issues

**Database Connection Error**
- Check database credentials in `config/database.php`
- Verify MySQL service is running
- Check firewall settings

**Permission Denied**
- Verify web server has write access to required directories
- Check SELinux settings if applicable

**Email Not Sending**
- Verify SMTP settings in `config/settings.php`
- Check if mail() function is enabled
- Test with simple PHP mail script

**Session Issues**
- Check PHP session configuration
- Verify session directory permissions
- Clear browser cookies and cache

### Log Files
- Application logs: `logs/error.log`
- Access logs: Check web server logs
- Database errors: `logs/database.log`

## Security Checklist

- [ ] SSL certificate installed and configured
- [ ] Install directory deleted
- [ ] Default passwords changed
- [ ] File permissions properly set
- [ ] Regular backups configured
- [ ] Security headers configured
- [ ] Error reporting disabled in production
- [ ] Database user has minimal privileges
- [ ] Web server security configured

## Support

For technical support or questions:
- Check the documentation in `/documentation/`
- Review error logs in `/logs/`
- Contact system administrator

## Version Information
- Version: 1.0.0
- PHP Version: 7.4+
- MySQL Version: 5.7+
- Last Updated: 2025