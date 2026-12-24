import { isEmail } from "@/features/auth/useAuthForm";

/** البريد اختياري: بدونه تُرسل الدعوة كرابط */
export function validateInvite(email: string, roles: string[]) {
  return {
    email: email.trim() !== "" && !isEmail(email.trim()),
    roles: roles.length === 0,
  };
}
