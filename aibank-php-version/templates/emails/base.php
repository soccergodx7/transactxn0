<?php /* Variables: $content (inner), $name, $resetUrl, etc. */ ?>
<table width="100%" bgcolor="#0f172a" cellpadding="0" cellspacing="0" style="padding:24px;font-family:Arial,Helvetica,sans-serif;color:#e5e7eb">
  <tr>
    <td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#111827;border:1px solid #1f2937;border-radius:12px;padding:24px">
        <tr><td style="font-size:22px;font-weight:700;padding-bottom:8px;"><?= e(APP_NAME) ?></td></tr>
        <tr><td style="font-size:14px;color:#9ca3af;padding-bottom:16px;">Automated notification</td></tr>
        <tr><td><?= $content ?? '' ?></td></tr>
        <tr><td style="font-size:12px;color:#9ca3af;padding-top:24px">This is an automated email. Do not reply.</td></tr>
      </table>
    </td>
  </tr>
</table>
