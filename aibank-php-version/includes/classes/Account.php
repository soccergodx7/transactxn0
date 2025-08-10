<?php
class Account {
  public static function getOrCreateDefaultAccount(int $userId): array {
    $pdo = Database::connection();
    $stmt = $pdo->prepare('SELECT * FROM accounts WHERE user_id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $acc = $stmt->fetch();
    if ($acc) return $acc;

    $accountNumber = '10' . str_pad((string)random_int(0, 999999999), 9, '0', STR_PAD_LEFT);
    $pdo->prepare('INSERT INTO accounts(user_id, account_number, balance, currency, created_at) VALUES(?,?,?,?,NOW())')
        ->execute([$userId, $accountNumber, '0.00', 'USD']);
    $id = (int)$pdo->lastInsertId();
    return ['id' => $id, 'user_id' => $userId, 'account_number' => $accountNumber, 'balance' => '0.00', 'currency' => 'USD'];
  }

  public static function findByAccountNumber(string $accNo): ?array {
    $stmt = Database::connection()->prepare('SELECT * FROM accounts WHERE account_number = ?');
    $stmt->execute([$accNo]);
    $acc = $stmt->fetch();
    return $acc ?: null;
  }

  public static function findById(int $id): ?array {
    $stmt = Database::connection()->prepare('SELECT * FROM accounts WHERE id = ?');
    $stmt->execute([$id]);
    $acc = $stmt->fetch();
    return $acc ?: null;
  }

  public static function byUser(int $userId): array {
    $stmt = Database::connection()->prepare('SELECT * FROM accounts WHERE user_id = ?');
    $stmt->execute([$userId]);
    return $stmt->fetchAll();
  }
}
