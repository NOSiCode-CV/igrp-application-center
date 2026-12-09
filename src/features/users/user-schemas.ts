import type { Messages } from "next-intl";
import { z } from "zod";

/**
 * Translator for `users.validation.*` — satisfied by
 * `useTranslations("users.validation")` / `getTranslations("users.validation")`.
 */
export type UsersValidationTranslator = (
  key: keyof Messages["users"]["validation"],
) => string;

export const makeInviteEmailFormSchema = (message: string) =>
  z.object({
    email: z.email({ message }).max(254),
  });
export type InviteEmailFormArgs = z.infer<
  ReturnType<typeof makeInviteEmailFormSchema>
>;

export const makeInviteOtpFormSchema = (t: UsersValidationTranslator) =>
  z.object({
    otpCode: z.string().regex(/^\d{6}$/, { message: t("otpDigits") }),
  });
export type InviteOtpFormArgs = z.infer<
  ReturnType<typeof makeInviteOtpFormSchema>
>;
