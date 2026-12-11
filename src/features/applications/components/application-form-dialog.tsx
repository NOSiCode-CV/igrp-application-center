"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  IGRPCombobox,
  IGRPDialogFormFooter,
  IGRPFormDialog,
  IGRPInputText,
  IGRPTextarea,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";
import { type Resolver, useForm } from "react-hook-form";

import {
  type ApplicationFormValues,
  appTypeCrud,
  type CreateApplicationFormValues,
  makeApplicationSchemas,
  normalizeCreateApplication,
  normalizeUpdateApplication,
  type UpdateApplicationFormValues,
} from "@/features/applications/app-schemas";
import {
  useCreateApplication,
  useUpdateApplication,
} from "@/features/applications/use-applications";
import { useServerErrorMessage } from "@/i18n/server-error";
import { useStatusOptions } from "@/i18n/status";
import { ROUTES } from "@/lib/constants";

const FORM_ID = "application-form";

const APPLICATION_TYPE_OPTIONS = [
  { value: appTypeCrud.enum.INTERNAL, key: "internal" },
  { value: appTypeCrud.enum.EXTERNAL, key: "external" },
] as const;

const emptyValues: ApplicationFormValues = {
  name: "",
  code: "",
  owner: "",
  type: appTypeCrud.enum.INTERNAL,
  slug: "",
  url: "",
  description: "",
  status: "ACTIVE",
  picture: "",
};

interface ApplicationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  application?: ApplicationDTO;
}

export function ApplicationFormDialog({
  open,
  onOpenChange,
  application,
}: ApplicationFormDialogProps) {
  const router = useRouter();
  const t = useTranslations("applications.form");
  const td = useTranslations("applications.dialog");
  const tv = useTranslations("applications.validation");
  const tc = useTranslations("common");
  const serverError = useServerErrorMessage();
  const baseStatusOptions = useStatusOptions();
  const schemas = useMemo(() => makeApplicationSchemas(tv), [tv]);
  const { igrpToast } = useIGRPToast();
  const { mutateAsync: createApplication } = useCreateApplication();
  const { mutateAsync: updateApplication } = useUpdateApplication();

  const isEdit = !!application;

  const defaultValues = useMemo<ApplicationFormValues>(
    () =>
      application
        ? {
            name: application.name,
            code: application.code,
            owner: application.owner ?? "",
            type: application.type as "INTERNAL" | "EXTERNAL",
            slug: application.slug || "",
            url: application.url || "",
            description: application.description || "",
            status: application.status,
            picture: application.picture || "",
          }
        : emptyValues,
    [application],
  );

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(
      isEdit
        ? schemas.UpdateApplicationSchema
        : schemas.CreateApplicationSchema,
    ) as Resolver<ApplicationFormValues>,
    defaultValues,
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  // The dialog stays mounted while closed: start each opening from the record.
  useEffect(() => {
    if (open) form.reset(defaultValues);
  }, [open, defaultValues, form]);

  const type = form.watch("type");
  const status = form.watch("status");

  const applicationTypeOptions = useMemo(
    () =>
      APPLICATION_TYPE_OPTIONS.map((option) => ({
        value: option.value,
        label: t(`types.${option.key}`),
      })),
    [t],
  );

  const statusOptions = useMemo(
    () =>
      status === "TEMPORARY"
        ? [
            ...baseStatusOptions,
            { value: "TEMPORARY", label: tc("status.temporary") },
          ]
        : baseStatusOptions,
    [status, baseStatusOptions, tc],
  );

  const onSubmit = async (values: ApplicationFormValues) => {
    const toastId = isEdit ? "applications.update" : "applications.create";
    try {
      if (isEdit) {
        const result = await updateApplication({
          code: application.code,
          data: normalizeUpdateApplication(
            values as UpdateApplicationFormValues,
          ),
        });
        if (!result.success) throw new Error(result.error);
      } else {
        const result = await createApplication(
          normalizeCreateApplication(values as CreateApplicationFormValues),
        );
        if (!result.success) throw new Error(result.error);
      }
      igrpToast({
        id: toastId,
        type: "success",
        title: isEdit ? t("toasts.updatedTitle") : t("toasts.createdTitle"),
      });
      onOpenChange(false);
      if (!isEdit) router.push(`${ROUTES.APPLICATIONS}/${values.code}`);
    } catch (error) {
      // No onOpenChange: the dialog stays open with what the user typed.
      igrpToast({
        id: toastId,
        type: "error",
        title: isEdit ? t("toasts.updateError") : t("toasts.createError"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : tc("unknownError"),
      });
    }
  };

  return (
    <IGRPFormDialog
      size="md"
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? td("editTitle") : td("newTitle")}
      description={isEdit ? td("editDescription") : td("newDescription")}
      dirtyGuard
      dirty={form.formState.isDirty}
      footer={
        <IGRPDialogFormFooter
          form={FORM_ID}
          submitLabel={isEdit ? t("save") : t("create")}
          pending={form.formState.isSubmitting}
        />
      }
    >
      <Form {...form}>
        <form
          id={FORM_ID}
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <IGRPInputText
            name="name"
            label={t("name")}
            placeholder={t("namePlaceholder")}
            required
            autoComplete="off"
            maxLength={255}
          />
          <IGRPInputText
            name="code"
            label={t("code")}
            placeholder={t("codePlaceholder")}
            disabledReason={isEdit ? t("codeLocked") : undefined}
            required
            disabled={isEdit}
            autoComplete="off"
            spellCheck={false}
            maxLength={255}
            onChange={(e) =>
              form.setValue(
                "code",
                e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
              )
            }
          />
          <IGRPCombobox
            name="type"
            label={t("type")}
            options={applicationTypeOptions}
            showSearch={false}
            onChange={(value) => {
              if (value === "INTERNAL") form.setValue("url", "");
              else form.setValue("slug", "");
            }}
          />
          {type === "INTERNAL" && (
            <IGRPInputText
              name="slug"
              label={t("slug")}
              placeholder={t("slugPlaceholder")}
              helperText={t("slugHelp")}
              required
              maxLength={255}
            />
          )}
          {type === "EXTERNAL" && (
            <IGRPInputText
              name="url"
              type="url"
              label={t("url")}
              placeholder={t("urlPlaceholder")}
              required
              autoComplete="off"
            />
          )}
          <IGRPTextarea
            name="description"
            label={t("description")}
            maxLength={255}
            showCounter
            rows={3}
            placeholder={t("descriptionPlaceholder")}
            className="resize-none"
          />
          {isEdit && (
            <IGRPCombobox
              name="status"
              label={t("status")}
              placeholder={t("statusPlaceholder")}
              options={statusOptions}
              showSearch={false}
            />
          )}
        </form>
      </Form>
    </IGRPFormDialog>
  );
}
