<?php ob_start(); ?>
<p>Hello <?= e($name ?? 'Customer') ?>,</p>
<p>We received a request to reset your password. Click the button below to choose a new password:</p>
<p style="margin:24px 0"><a href="<?= e($resetUrl ?? '#') ?>" style="background:#22d3ee;color:#031318;padding:10px 14px;border-radius:8px;text-decoration:none">Reset Password</a></p>
<p>If you did not request this, you can safely ignore this message.</p>
<?php $content = ob_get_clean(); ?>
