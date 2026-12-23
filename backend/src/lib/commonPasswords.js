const commonPasswords = new Set([
  "1234567890",
  "password123",
  "qwerty1234",
  "letmein1234",
  "welcome1234",
  "admin123456",
  "abc1234567",
  "iloveyou123",
]);

export function isCommonPassword(password) {
  return commonPasswords.has(password.trim().toLowerCase());
}
