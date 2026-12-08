import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

/**
 * Puts API field errors on their form fields. `rename` maps request field
 * names to form field names. Returns true when at least one was set.
 */
export function applyFieldErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  fieldErrors: Record<string, string> | undefined,
  rename: Record<string, Path<T>> = {},
): boolean {
  if (!fieldErrors) return false;
  const known = new Set(Object.keys(form.getValues()));
  let first = true;
  for (const [key, message] of Object.entries(fieldErrors)) {
    const name = (rename[key] ?? key) as Path<T>;
    if (!known.has(String(name).split(".")[0])) continue;
    form.setError(name, { type: "server", message }, { shouldFocus: first });
    first = false;
  }
  return !first;
}
