import { z } from "zod";
import {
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

export { loginSchema, registerSchema, forgotPasswordSchema };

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
