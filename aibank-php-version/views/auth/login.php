<div class="card" style="max-width:520px;margin:24px auto">
  <h2>Login</h2>
  <form method="post" action="<?= e(BASE_URL) ?>/auth/login">
    <?= csrf_input() ?>
    <label>Email</label>
    <input class="input" type="email" name="email" required />
    <div style="height:12px"></div>
    <label>Password</label>
    <input class="input" type="password" name="password" required />
    <div style="height:16px"></div>
    <button class="btn primary" type="submit">Login</button>
    <a class="btn" href="<?= e(BASE_URL) ?>/auth/forgot">Forgot password?</a>
  </form>
</div>
