import { isValidPhoneNumber } from "./phoneNumber";

export const MAX_DEPOSIT = 10_000_000;
export const MAX_BORROW_DAYS = 365;

export function validateProfileForm({ fullName, phoneNumber }) {
  if (!fullName || fullName.trim().length < 2) {
    return "Please enter your full name (at least 2 characters).";
  }
  if (!isValidPhoneNumber(phoneNumber)) {
    return "Please enter a valid phone number (7–15 digits).";
  }
  return null;
}

export function validateItemForm({
  title,
  description,
  localityId,
  depositAmount,
  maxBorrowDays,
}) {
  if (!title || title.trim().length < 2) {
    return "Please enter an item name.";
  }
  if (!localityId) {
    return "Please choose a locality.";
  }
  if (!description || description.trim().length < 5) {
    return "Please add a short description of the item.";
  }

  const deposit = Number(depositAmount);
  if (!Number.isFinite(deposit) || deposit < 0 || deposit > MAX_DEPOSIT) {
    return `Deposit must be between ₹0 and ₹${MAX_DEPOSIT.toLocaleString("en-IN")}.`;
  }

  if (
    maxBorrowDays !== "" &&
    maxBorrowDays !== null &&
    maxBorrowDays !== undefined
  ) {
    const days = Number(maxBorrowDays);
    if (!Number.isInteger(days) || days < 1 || days > MAX_BORROW_DAYS) {
      return `Max days must be a whole number from 1 to ${MAX_BORROW_DAYS}.`;
    }
  }

  return null;
}

export function validateBorrowForm({ startDate, endDate, maxBorrowDays }) {
  if (!startDate || !endDate) {
    return "Please select both a start date and a return date.";
  }
  if (endDate < startDate) {
    return "Return date must be on or after the start date.";
  }

  if (maxBorrowDays) {
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    const diffDays = Math.round((end - start) / 86_400_000) + 1;
    if (diffDays > Number(maxBorrowDays)) {
      return `This item can be borrowed for up to ${maxBorrowDays} days at a time.`;
    }
  }

  return null;
}

export function validateHandoffForm(form, request) {
  if (!form.pickup_location?.trim()) {
    return "Please enter a pickup location or landmark.";
  }
  if (!form.return_location?.trim()) {
    return "Please enter a return location or landmark.";
  }
  if (!isValidPhoneNumber(form.owner_contact_phone)) {
    return "Please enter a valid lender phone number.";
  }

  const pickupTime = new Date(form.pickup_at);
  const returnTime = new Date(form.return_at);
  const requestStart = new Date(`${request.start_date}T00:00:00`);
  const requestEnd = new Date(`${request.end_date}T23:59:59`);

  if (
    Number.isNaN(pickupTime.getTime()) ||
    Number.isNaN(returnTime.getTime()) ||
    pickupTime < requestStart ||
    pickupTime > requestEnd ||
    returnTime < pickupTime ||
    returnTime > requestEnd
  ) {
    return "Choose pickup and return times within the requested dates, with return after pickup.";
  }

  return null;
}
