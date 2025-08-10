<div class="card" style="max-width:520px;margin:24px auto">
  <h2>Forgot Password</h2>
  <form method="post" action="<?= e(BASE_URL) ?>/auth/forgot">
    <?= csrf_input() ?>
    <label>Email</label>
    <input class="input" type="email" name="email" required />
    <div style="height:16px"></div>
    <button class="btn primary" type="submit">Send Reset Link</button>
  </form>
  <p class="small">We will email you a link to reset your password if the account exists.</p>
</div>
