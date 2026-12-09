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
