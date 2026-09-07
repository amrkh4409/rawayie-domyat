import { z } from "zod";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from "@/lib/api/schemas";

/**
 * Form-facing auth schemas (M4 §26). Wire constraints live centrally in
 * lib/api/schemas.ts; this layer composes them for react-hook-form resolvers
 * and adds form-only shapes (e.g. token comes from the email-link URL, not
 * the reset form).
 */

export {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
};

/**
 * The form collects newPassword only — `token` is read from the URL and
 * merged in at submit time before calling the API boundary schema.
 */
export const resetPasswordFormSchema = z.object({
  newPassword: z.string().min(8),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordFormSchema>;

export type AuthTranslationFn = (
  key: any,
  values?: any,
) => string;

/**
 * Localized schema factories using messages from auth.validation
 */
export function getLoginSchema(t?: AuthTranslationFn) {
  if (!t) return loginSchema;
  return z.object({
    email: z.string().min(1, t("emailRequired")).email(t("invalidEmail")),
    password: z
      .string()
      .min(1, t("passwordRequired"))
      .min(8, t("passwordMinLength")),
  });
}

export function getRegisterSchema(t?: AuthTranslationFn) {
  if (!t) return registerSchema;
  return z.object({
    name: z
      .string()
      .min(1, t("nameRequired"))
      .min(2, t("nameMinLength"))
      .max(100, t("nameMaxLength")),
    email: z.string().min(1, t("emailRequired")).email(t("invalidEmail")),
    password: z
      .string()
      .min(1, t("passwordRequired"))
      .min(8, t("passwordMinLength")),
  });
}

export function getForgotPasswordSchema(t?: AuthTranslationFn) {
  if (!t) return forgotPasswordSchema;
  return z.object({
    email: z.string().min(1, t("emailRequired")).email(t("invalidEmail")),
  });
}

export function getResetPasswordFormSchema(t?: AuthTranslationFn) {
  if (!t) return resetPasswordFormSchema;
  return z.object({
    newPassword: z
      .string()
      .min(1, t("newPasswordRequired"))
      .min(8, t("passwordMinLength")),
  });
}

export function getChangePasswordSchema(t?: AuthTranslationFn) {
  if (!t) return changePasswordSchema;
  return z
    .object({
      currentPassword: z
        .string()
        .min(1, t("passwordRequired"))
        .min(8, t("passwordMinLength")),
      newPassword: z
        .string()
        .min(1, t("newPasswordRequired"))
        .min(8, t("passwordMinLength")),
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: t("newPasswordDifferent"),
      path: ["newPassword"],
    });
}
