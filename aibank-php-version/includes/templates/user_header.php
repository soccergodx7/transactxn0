<?php
// User Header Template
$db = Database::getInstance();
$settings = $db->fetch("SELECT * FROM website_settings ORDER BY id DESC LIMIT 1");
?>
<header class="user-header">
    <div class="header-content">
        <div class="header-left">
            <h1><?php echo htmlspecialchars($settings['bank_name'] ?? 'AIBank'); ?></h1>
        </div>
        
        <div class="header-right">
            <div class="user-info">
                <span>Welcome, <?php echo htmlspecialchars($_SESSION['user_name']); ?></span>
                
                <?php if ($_SESSION['user_role'] === 'admin'): ?>
                    <a href="/admin/" class="admin-link">Admin Panel</a>
                <?php endif; ?>
                
                <a href="/auth.php?action=logout" class="logout-btn">Logout</a>
            </div>
        </div>
    </div>
</header>

<style>
.user-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 1rem 0;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.header-content {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.header-left h1 {
    margin: 0;
    font-size: 1.5rem;
}

.user-info {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.admin-link,
.logout-btn {
    color: white;
    text-decoration: none;
    padding: 0.5rem 1rem;
    border: 1px solid rgba(255,255,255,0.3);
    border-radius: 4px;
    transition: background 0.3s;
}

.admin-link:hover,
.logout-btn:hover {
    background: rgba(255,255,255,0.1);
}

@media (max-width: 768px) {
    .header-content {
        flex-direction: column;
        gap: 1rem;
    }
    
    .user-info {
        flex-wrap: wrap;
        justify-content: center;
    }
}
</style>