<?php
class Mailer {
  private string $from;
  private string $fromName;

  public function __construct(string $from = MAIL_FROM_ADDRESS, string $fromName = MAIL_FROM_NAME) {
    $this->from = $from;
    $this->fromName = $fromName;
  }

  public function send(string $to, string $subject, string $html): bool {
    $headers = [];
    $headers[] = 'MIME-Version: 1.0';
    $headers[] = 'Content-type: text/html; charset=utf-8';
    $headers[] = 'From: ' . $this->fromName . ' <' . $this->from . '>';
    $headers[] = 'Reply-To: ' . $this->from;
    $headers[] = 'X-Mailer: PHP/' . phpversion();
    return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $html, implode("\r\n", $headers));
  }

  public function render(string $template, array $data = []): string {
    extract($data, EXTR_SKIP);
    ob_start();
    include __DIR__ . '/../../templates/emails/' . $template . '.php';
    $content = ob_get_clean();
    // Wrap in base layout
    ob_start();
    include __DIR__ . '/../../templates/emails/base.php';
    return ob_get_clean();
  }

  public function sendPasswordReset(string $email, string $name, string $resetUrl): bool {
    $html = $this->render('password_reset', compact('name', 'resetUrl'));
    return $this->send($email, APP_NAME . ' Password Reset', $html);
  }

  public function sendTransactionAlert(string $email, string $name, array $tx): bool {
    $html = $this->render('transaction_alert', compact('name', 'tx'));
    return $this->send($email, APP_NAME . ' Transaction Alert', $html);
  }
}
