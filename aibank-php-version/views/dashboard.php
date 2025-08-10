<?php
$accounts = Account::byUser($currentUser['id']);
$acc = $accounts[0] ?? Account::getOrCreateDefaultAccount($currentUser['id']);
$recent = Transaction::recentForUser($currentUser['id']);
?>
<div class="grid two">
  <div class="card">
    <h2>Your Account</h2>
    <p>Account Number: <strong><?= e($acc['account_number']) ?></strong></p>
    <p>Balance: <strong>$<?= number_format((float)$acc['balance'], 2) ?> <?= e($acc['currency']) ?></strong></p>
    <p><a class="btn primary" href="<?= e(BASE_URL) ?>/transfer">Make a Transfer</a></p>
  </div>
  <div class="card">
    <h2>Quick Actions</h2>
    <p>
      <a class="btn" href="<?= e(BASE_URL) ?>/transactions">View Transactions</a>
    </p>
  </div>
</div>

<div class="card">
  <h2>Recent Transactions</h2>
  <table class="table">
    <thead>
      <tr><th>Date</th><th>Account</th><th>Type</th><th>Amount</th><th>Description</th></tr>
    </thead>
    <tbody>
      <?php foreach ($recent as $t): ?>
        <tr>
          <td><?= e($t['created_at']) ?></td>
          <td><?= e($t['account_number']) ?></td>
          <td><?= e($t['type']) ?></td>
          <td>$<?= number_format((float)$t['amount'], 2) ?></td>
          <td><?= e($t['description']) ?></td>
        </tr>
      <?php endforeach; if (empty($recent)): ?>
        <tr><td colspan="5" class="small">No transactions yet.</td></tr>
      <?php endif; ?>
    </tbody>
  </table>
</div>
