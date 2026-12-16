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
import { useFormContext, useWatch } from "react-hook-form";

import { type CatalogGroup, isEditableToken } from "../catalog";
import { effectiveColor, pairForeground } from "../lib/branding-contrast";
import type { BrandingFormValues } from "../lib/branding-mapper";
import { BRANDING_DEFAULTS } from "../token-defaults";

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
                    {/* Given value, IGRPInputColor is not bound to the form; the ref sends focus to its value input. */}
                    <div
                      className="min-w-0 flex-1"
                      ref={(el) =>
                        field.ref(
                          el && {
                            focus: () =>
                              el
                                .querySelector<HTMLInputElement>(
                                  "input:not([type=color])",
                                )
                                ?.focus(),
                          },
                        )
                      }
                    >
                      <IGRPInputColor
                        label={label}
                        value={value || BRANDING_DEFAULTS[mode][token.name]}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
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
