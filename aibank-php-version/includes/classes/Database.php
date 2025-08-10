<?php
class Database {
  private static ?PDO $pdo = null;

  public static function connection(): PDO {
    if (self::$pdo === null) {
      $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
      $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
      ];
      self::$pdo = new PDO($dsn, DB_USER, DB_PASSWORD, $options);
    }
    return self::$pdo;
  }

  public static function begin(): void { self::connection()->beginTransaction(); }
  public static function commit(): void { self::connection()->commit(); }
  public static function rollback(): void { if (self::connection()->inTransaction()) self::connection()->rollBack(); }
}
