<?php $token = $_GET['token'] ?? ''; ?>
<div class="card" style="max-width:520px;margin:24px auto">
  <h2>Reset Password</h2>
  <form method="post" action="<?= e(BASE_URL) ?>/auth/reset">
    <?= csrf_input() ?>
    <input type="hidden" name="token" value="<?= e($token) ?>" />
    <label>New Password</label>
    <input class="input" type="password" name="password" minlength="8" required />
    <div style="height:16px"></div>
    <button class="btn primary" type="submit">Update Password</button>
  </form>
</div>
