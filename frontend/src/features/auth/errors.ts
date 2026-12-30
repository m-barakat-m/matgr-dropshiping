import { ApiError } from "@/lib/api";

const known = [
  "EMAIL_TAKEN",
  "INVALID_CREDENTIALS",
  "EMAIL_NOT_VERIFIED",
  "TOKEN_INVALID_OR_EXPIRED",
  "TOKEN_EXPIRED",
  "REFRESH_REUSED",
  "CSRF_INVALID",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "VALIDATION_ERROR",
  "RATE_LIMITED",
  "OAUTH_FAILED",
  "NETWORK",
  "NOT_FOUND",
  "INVALID_STATUS_TRANSITION",
  "ORDER_LOCKED",
  "ROLE_IN_USE",
  "GOVERNORATE_ALREADY_ZONED",
  "INSUFFICIENT_BALANCE",
  "SUBSCRIPTION_UNAVAILABLE",
  "ORDER_NOT_FOUND",
  "STORE_NOT_FOUND",
  "ORDER_REJECTED",
  "ALREADY_MEMBER",
  "LAST_OWNER",
  "OUT_OF_STOCK",
  "COUPON_INVALID",
  "COUPON_CODE_TAKEN",
  "SHIPPING_UNAVAILABLE",
  "IDEMPOTENCY_CONFLICT",
  "SLUG_TAKEN",
  "IMAGE_LIMIT",
  "STORAGE_ERROR",
  "UPLOADS_UNAVAILABLE",
  "TOPUP_ALREADY_REVIEWED",
  "THEME_NOT_FOR_SALE",
  "THEME_ALREADY_OWNED",
];

/** مفتاح الترجمة لكود الخطأ القادم من الخادم */
export function errorKey(error: unknown): string {
  const code = error instanceof ApiError ? error.code : String(error);
  return `errors.${known.includes(code) ? code : "UNKNOWN"}`;
}
