export function isValidPhoneNumber(value) {
  if (typeof value !== "string") return false;

  const phoneNumber = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(phoneNumber)) return false;

  const digitCount = phoneNumber.replace(/\D/g, "").length;
  return digitCount >= 7 && digitCount <= 15;
}
