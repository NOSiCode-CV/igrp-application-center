"use client";

import Image from "next/image";
import { useCallback, useState } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  IGRPButton,
  IGRPInputFile,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import { FormProvider, useForm, useFormContext } from "react-hook-form";

import type { BrandingFormValues, LogoSlotKey } from "../lib/branding-mapper";
import { readImageSize } from "../lib/image-size";

type Variant = "light" | "dark";

// react-dropzone format. Keep in step with FAVICON_ACCEPT (branding-rules).
const FAVICON_TYPES: Record<string, string[]> = {
  "image/png": [".png"],
  "image/x-icon": [".ico"],
  "image/vnd.microsoft.icon": [".ico"],
};
// The schema takes any image/*; the hint lists the formats the app promises.
const LOGO_TYPES: Record<string, string[]> = {
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/gif": [".gif"],
  "image/webp": [".webp"],
  "image/svg+xml": [".svg"],
};

// shortcut: IGRPInputFile binds to the surrounding form by name; drop the wrapper when the DS lets onFilesChange drive it inside a form.
function LogoDropzone({
  fieldRef,
  ...props
}: {
  fieldRef: (instance: { focus: () => void } | null) => void;
} & React.ComponentProps<typeof IGRPInputFile>) {
  const local = useForm();
  return (
    <FormProvider {...local}>
      <div
        ref={(el) =>
          fieldRef(
            el && {
              focus: () =>
                el
                  .querySelector<HTMLElement>("[role=button], button, input")
                  ?.focus(),
            },
          )
        }
      >
        <IGRPInputFile {...props} name="file" />
      </div>
    </FormProvider>
  );
}

export function LogoField({ slot }: { slot: LogoSlotKey }) {
  const t = useTranslations("branding.logos");
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(`${slot}.title`)}</CardTitle>
        <CardDescription>{t(`${slot}.description`)}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <LogoVariant slot={slot} variant="light" />
        <LogoVariant slot={slot} variant="dark" />
      </CardContent>
    </Card>
  );
}

function LogoVariant({
  slot,
  variant,
}: {
  slot: LogoSlotKey;
  variant: Variant;
}) {
  const t = useTranslations("branding.logos");
  const { control, getValues, resetField, setValue, watch } =
    useFormContext<BrandingFormValues>();
  const name = `logos.${slot}.${variant}` as const;
  const value = watch(name);

  // New key whenever the value changes to a non-pick (Descartar, Repor, post-save
  // reset, remove saved): the dropzone keeps its own file list and must restart.
  const [epoch, setEpoch] = useState(0);
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    if (!(value instanceof File)) setEpoch((e) => e + 1);
  }

  // Only a null after a pick goes back to the saved image; a repeat is ignored.
  const onChange = useCallback(
    async (file: File | null) => {
      const current = getValues(name);
      if (!file) {
        if (current instanceof File) {
          resetField(name);
          if (slot === "wide" && variant === "light") {
            resetField("logos.wide.width");
            resetField("logos.wide.height");
          }
        }
        return;
      }
      if (file === current) return;
      setValue(name, file, { shouldDirty: true, shouldValidate: true });
      if (slot === "wide" && variant === "light") {
        const size = await readImageSize(file);
        // A reset or re-pick during the read makes this size stale.
        if (getValues(name) !== file) return;
        setValue("logos.wide.width", size?.width, { shouldDirty: true });
        setValue("logos.wide.height", size?.height, { shouldDirty: true });
      }
    },
    [getValues, name, resetField, setValue, slot, variant],
  );

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-2">
          {typeof value === "string" && value !== "" && (
            <div className="flex items-center gap-3 rounded-lg border p-2">
              <Image
                src={value}
                alt={t("current")}
                width={48}
                height={48}
                unoptimized
                className="size-12 rounded-md object-contain"
              />
              <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                {value}
              </span>
              <IGRPButton
                type="button"
                variant="ghost"
                onClick={() =>
                  setValue(name, "", {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                {t("remove")}
              </IGRPButton>
            </div>
          )}
          <LogoDropzone
            key={epoch}
            fieldRef={field.ref}
            error={fieldState.error?.message}
            variant="dropzone"
            multiple={false}
            maxFiles={1}
            maxSize={slot === "favicon" ? 256 * 1024 : 1024 * 1024}
            acceptTypes={slot === "favicon" ? FAVICON_TYPES : LOGO_TYPES}
            label={t(variant)}
            dropzoneLabel={t("drop")}
            onFilesChange={(files) => onChange(files[0] ?? null)}
          />
        </div>
      )}
    />
  );
}
