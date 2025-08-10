<?php
function e(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
function redirect(string $path): void { header('Location: ' . BASE_URL . $path); exit; }
function is_post(): bool { return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST'; }

function csrf_input(): string {
  $token = Security::csrfToken();
  return '<input type="hidden" name="csrf_token" value="' . e($token) . '">';
}

function flash_set(string $key, string $message): void { $_SESSION['flash'][$key] = $message; }
function flash_get(string $key): ?string {
  if (!empty($_SESSION['flash'][$key])) { $m = $_SESSION['flash'][$key]; unset($_SESSION['flash'][$key]); return $m; }
  return null;
}
