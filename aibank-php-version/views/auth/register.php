<div class="card" style="max-width:520px;margin:24px auto">
  <h2>Create Account</h2>
  <form method="post" action="<?= e(BASE_URL) ?>/auth/register">
    <?= csrf_input() ?>
    <label>Full Name</label>
    <input class="input" type="text" name="name" required />
    <div style="height:12px"></div>
    <label>Email</label>
    <input class="input" type="email" name="email" required />
    <div style="height:12px"></div>
    <label>Password</label>
    <input class="input" type="password" name="password" minlength="8" required />
    <div style="height:16px"></div>
    <button class="btn primary" type="submit">Sign Up</button>
  </form>
</div>
