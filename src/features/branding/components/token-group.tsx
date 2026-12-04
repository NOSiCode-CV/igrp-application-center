"use client";

import { useState } from "react";

import type { IGRPBrandingMode } from "@igrp/framework-next-types";
import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  cn,
  FormField,
  IGRPIcon,
  IGRPInputColor,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import {
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form";

import { type CatalogGroup, isEditableToken } from "../catalog";
import { effectiveColor, pairForeground } from "../lib/branding-contrast";
import type { BrandingFormValues } from "../lib/branding-mapper";
import { BRANDING_DEFAULTS } from "../token-defaults";

/**
 * `IGRPInputColor` binds itself to the surrounding form and ignores `value` there, so an
 * empty field would show no colour. A throwaway form isolates it and feeds the effective
 * colour (draft or Default); changes go back to the real field through `onChange`.
 * The wrapper registers a focus-delegating ref with the real form, so error focus and
 * `setFocus` reach the value input.
 */
// shortcut: IGRPInputColor ignores value inside a form, so it runs in a throwaway form; drop ColorControl when the DS honours value in a form.
function ColorControl({
  value,
  onChange,
  fieldRef,
  ...props
}: {
  value: string;
  onChange: (value: string) => void;
  fieldRef: (instance: { focus: () => void } | null) => void;
} & Omit<React.ComponentProps<typeof IGRPInputColor>, "value" | "onChange">) {
  const local = useForm({ values: { color: value } });
  return (
    <FormProvider {...local}>
      <div
        ref={(el) =>
          fieldRef(
            el && {
              focus: () =>
                el
                  .querySelector<HTMLInputElement>("input:not([type=color])")
                  ?.focus(),
            },
          )
        }
      >
        <IGRPInputColor {...props} name="color" onChange={onChange} />
      </div>
    </FormProvider>
  );
}

/** One collapsible group of colour fields. Forced open while it holds an error. */
export function TokenGroup({
  group,
  mode,
  defaultOpen = false,
}: {
  group: CatalogGroup;
  mode: IGRPBrandingMode;
  defaultOpen?: boolean;
}) {
  const t = useTranslations("branding");
  const ta = useTranslations("branding.actions");
  const { control, formState, setFocus } = useFormContext<BrandingFormValues>();
  const draft = useWatch({ control, name: `tokens.${mode}` }) ?? {};
  const [open, setOpen] = useState(defaultOpen);
  const tokens = group.tokens.filter((token) =>
    isEditableToken(mode, token.name),
  );
  const hasError = tokens.some(
    (token) => formState.errors.tokens?.[mode]?.[token.name],
  );
  const isOpen = open || hasError;

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setOpen}
      className="rounded-lg border"
    >
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 px-4 py-3 text-sm font-medium">
        {t(`groups.${group.key}`)}
        <IGRPIcon
          iconName="ChevronDown"
          className={cn("size-4 transition-transform", isOpen && "rotate-180")}
          aria-hidden="true"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
        {tokens.map((token) => {
          const label = t(`tokens.${token.labelKey}`);
          const foreground = pairForeground(token.name);
          // The DS measures --link against the dark card, --primary against white text (dark) or Papel (light).
          const contrastWith = foreground
            ? effectiveColor(mode, foreground, draft)
            : token.name === "--primary"
              ? mode === "dark"
                ? "#ffffff"
                : "#f7f9fc"
              : token.name === "--link"
                ? "#0c2240"
                : undefined;
          return (
            <FormField
              key={`${mode}${token.name}`}
              control={control}
              name={`tokens.${mode}.${token.name}`}
              render={({ field, fieldState }) => {
                const value =
                  typeof field.value === "string" ? field.value : "";
                return (
                  <div className="flex items-start gap-2 scroll-mb-24">
                    <div className="min-w-0 flex-1">
                      <ColorControl
                        label={label}
                        value={value || BRANDING_DEFAULTS[mode][token.name]}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        fieldRef={field.ref}
                        defaultFormat="oklch"
                        contrastWith={contrastWith}
                        error={fieldState.error?.message}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={!value}
                      aria-label={ta("clear", { token: label })}
                      onClick={() => {
                        field.onChange("");
                        setFocus(field.name);
                      }}
                    >
                      <IGRPIcon
                        iconName="RotateCcw"
                        className="size-4"
                        aria-hidden="true"
                      />
                    </Button>
                  </div>
                );
              }}
            />
          );
        })}
      </CollapsibleContent>
    </Collapsible>
  );
}
