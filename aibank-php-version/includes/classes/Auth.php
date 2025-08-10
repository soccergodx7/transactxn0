<?php
class Auth {
  public static function user(): ?array {
    if (!empty($_SESSION['user_id'])) {
      return User::findById((int)$_SESSION['user_id']);
    }
    return null;
  }

  public static function requireAuth(): void {
    if (!self::user()) {
      $_SESSION['flash_error'] = 'Please login to continue.';
      header('Location: ' . BASE_URL . '/auth/login');
      exit;
    }
  }

  public static function login(string $email, string $password): bool {
    $user = User::findByEmail($email);
    if (!$user) return false;
    if (!password_verify($password, $user['password_hash'])) return false;
    $_SESSION['user_id'] = (int)$user['id'];
    return true;
  }

  public static function register(string $name, string $email, string $password): bool {
    if (User::findByEmail($email)) return false;
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $pdo = Database::connection();
    $stmt = $pdo->prepare('INSERT INTO users(name, email, password_hash, role, created_at) VALUES(?,?,?,?,NOW())');
    $ok = $stmt->execute([$name, $email, $hash, 'user']);
    if ($ok) {
      $userId = (int)$pdo->lastInsertId();
      Account::getOrCreateDefaultAccount($userId);
      return true;
    }
    return false;
  }

  public static function logout(): void {
    session_destroy();
  }

  public static function forgotPassword(string $email): bool {
    $user = User::findByEmail($email);
    if (!$user) return true; // Do not reveal existence
    if (!Security::rateLimit('forgot_' . $user['id'], 3, 3600)) return true; // silently rate-limit
    $token = bin2hex(random_bytes(32));
    $expires = date('Y-m-d H:i:s', time() + 3600);
    $pdo = Database::connection();
    $pdo->prepare('DELETE FROM password_resets WHERE user_id = ?')->execute([$user['id']]);
    $pdo->prepare('INSERT INTO password_resets(user_id, token, expires_at) VALUES(?,?,?)')->execute([$user['id'], $token, $expires]);
    $resetUrl = BASE_URL . '/auth/reset?token=' . urlencode($token);
    $mailer = new Mailer();
    return $mailer->sendPasswordReset($user['email'], $user['name'], $resetUrl);
  }

  public static function resetPassword(string $token, string $password): bool {
    $pdo = Database::connection();
    $stmt = $pdo->prepare('SELECT pr.*, u.id as uid FROM password_resets pr JOIN users u ON u.id = pr.user_id WHERE token = ? AND expires_at > NOW()');
    $stmt->execute([$token]);
    $row = $stmt->fetch();
    if (!$row) return false;
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([$hash, $row['uid']]);
    $pdo->prepare('DELETE FROM password_resets WHERE user_id = ?')->execute([$row['uid']]);
    return true;
  }
}
