<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title><?= e(APP_NAME) ?></title>
  <link rel="stylesheet" href="<?= e(BASE_URL) ?>/assets/css/style.css" />
</head>
<body>
  <nav class="nav">
    <a href="<?= e(BASE_URL) ?>/" class="<?= ($route==='home'||$route==='')?'active':'' ?>">Home</a>
    <?php if ($currentUser): ?>
      <a href="<?= e(BASE_URL) ?>/dashboard" class="<?= $route==='dashboard'?'active':'' ?>">Dashboard</a>
      <a href="<?= e(BASE_URL) ?>/transfer" class="<?= $route==='transfer'?'active':'' ?>">Transfer</a>
      <a href="<?= e(BASE_URL) ?>/transactions" class="<?= $route==='transactions'?'active':'' ?>">Transactions</a>
      <a href="<?= e(BASE_URL) ?>/auth/logout">Logout</a>
    <?php else: ?>
      <a href="<?= e(BASE_URL) ?>/auth/login" class="<?= $route==='auth/login'?'active':'' ?>">Login</a>
      <a href="<?= e(BASE_URL) ?>/auth/register" class="<?= $route==='auth/register'?'active':'' ?>">Register</a>
    <?php endif; ?>
  </nav>
  <div class="container">
    <?php if (!empty($flashSuccess)): ?><div class="alert success"><?= e($flashSuccess) ?></div><?php endif; ?>
    <?php if (!empty($flashError)): ?><div class="alert error"><?= e($flashError) ?></div><?php endif; ?>
