<?php $items = Transaction::recentForUser($currentUser['id'], 50); ?>
<div class="card">
  <h2>Transactions</h2>
  <table class="table">
    <thead>
      <tr><th>Date</th><th>Account</th><th>Type</th><th>Amount</th><th>Description</th><th>Status</th></tr>
    </thead>
    <tbody>
      <?php foreach ($items as $t): ?>
        <tr>
          <td><?= e($t['created_at']) ?></td>
          <td><?= e($t['account_number']) ?></td>
          <td><?= e($t['type']) ?></td>
          <td>$<?= number_format((float)$t['amount'], 2) ?></td>
          <td><?= e($t['description']) ?></td>
          <td><?= e($t['status'] ?? 'completed') ?></td>
        </tr>
      <?php endforeach; if (empty($items)): ?>
        <tr><td colspan="6" class="small">No transactions.</td></tr>
      <?php endif; ?>
    </tbody>
  </table>
</div>
