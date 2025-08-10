<?php ob_start(); ?>
<p>Hello <?= e($name ?? 'Customer') ?>,</p>
<p>A <?= e($tx['type'] ?? 'transaction') ?> of <strong>$<?= number_format((float)($tx['amount'] ?? 0), 2) ?></strong> was posted on your account <?= e($tx['account'] ?? '') ?>.</p>
<ul>
  <li>Description: <?= e($tx['description'] ?? 'N/A') ?></li>
  <li>Date: <?= e($tx['created_at'] ?? date('Y-m-d H:i:s')) ?></li>
</ul>
<p>If you did not authorize this activity, please contact support immediately.</p>
<?php $content = ob_get_clean(); ?>
