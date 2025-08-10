<?php $acc = Account::byUser($currentUser['id'])[0] ?? Account::getOrCreateDefaultAccount($currentUser['id']); ?>
<div class="card" style="max-width:640px;margin:24px auto">
  <h2>Transfer Funds</h2>
  <p class="small">From account: <?= e($acc['account_number']) ?> — Balance: $<?= number_format((float)$acc['balance'], 2) ?></p>
  <form method="post" action="<?= e(BASE_URL) ?>/transfer">
    <?= csrf_input() ?>
    <label>To Account Number</label>
    <input class="input" type="text" name="to_account" minlength="6" required />
    <div style="height:12px"></div>
    <label>Amount (USD)</label>
    <input class="input" type="number" step="0.01" min="0.01" name="amount" required />
    <div style="height:12px"></div>
    <label>Description</label>
    <input class="input" type="text" name="description" placeholder="Payment" />
    <div style="height:16px"></div>
    <button class="btn primary" type="submit">Send</button>
  </form>
</div>
