<?php
class Transaction {
  public static function create(int $accountId, string $type, float $amount, string $description = 'N/A', string $status = 'completed'): int {
    $pdo = Database::connection();
    $pdo->prepare('INSERT INTO transactions(account_id, type, amount, description, status, created_at) VALUES(?,?,?,?,?,NOW())')
        ->execute([$accountId, $type, $amount, $description, $status]);
    return (int)$pdo->lastInsertId();
  }

  public static function recentForUser(int $userId, int $limit = 10): array {
    $stmt = Database::connection()->prepare('SELECT t.*, a.account_number FROM transactions t JOIN accounts a ON a.id = t.account_id WHERE a.user_id = ? ORDER BY t.id DESC LIMIT ?');
    $stmt->bindValue(1, $userId, PDO::PARAM_INT);
    $stmt->bindValue(2, $limit, PDO::PARAM_INT);
    $stmt->execute();
    return $stmt->fetchAll();
  }
}
