<div class="card">
  <h1>Welcome to <?= e(APP_NAME) ?></h1>
  <p class="small">A simple LAMP demo of core banking features: registration, login, dashboard, transfers, transactions, and email alerts using PHP's native mail().</p>
  <p>
    <a class="btn primary" href="<?= e(BASE_URL) ?>/auth/register">Get Started</a>
    <a class="btn" href="<?= e(BASE_URL) ?>/auth/login">Login</a>
  </p>
</div>

<div class="grid two">
  <div class="card">
    <h2>Secure Accounts</h2>
    <p>Each user gets a unique account number and secure balance tracking with transactional integrity.</p>
  </div>
  <div class="card">
    <h2>Email Notifications</h2>
    <p>Receive alerts for password resets and outgoing transfers using the built-in PHP mail() function.</p>
  </div>
</div>
