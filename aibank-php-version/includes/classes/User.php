<?php
class User {
  public static function findById(int $id): ?array {
    $stmt = Database::connection()->prepare('SELECT * FROM users WHERE id = ?');
    $stmt->execute([$id]);
    $user = $stmt->fetch();
    return $user ?: null;
  }

  public static function findByEmail(string $email): ?array {
    $stmt = Database::connection()->prepare('SELECT * FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    return $user ?: null;
  }
}
