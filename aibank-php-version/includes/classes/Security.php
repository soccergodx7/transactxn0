<?php
class Security {
  public static function csrfToken(): string {
    if (empty($_SESSION['csrf_token'])) {
      $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
  }

  public static function validateCsrf(string $token): bool {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
  }

  public static function sanitize(string $value): string { return htmlspecialchars($value, ENT_QUOTES, 'UTF-8'); }

  public static function rateLimit(string $key, int $limit, int $seconds): bool {
    $now = time();
    $_SESSION['rate'][$key] = array_filter($_SESSION['rate'][$key] ?? [], fn($t) => $t > $now - $seconds);
    if (count($_SESSION['rate'][$key]) >= $limit) return false;
    $_SESSION['rate'][$key][] = $now;
    return true;
  }
}
