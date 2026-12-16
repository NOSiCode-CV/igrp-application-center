"use client";

import { useEffect, useMemo } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  IGRP_LOCALE_NATIVE_NAMES,
  IGRP_LOCALES,
} from "@igrp/framework-next/i18n";
import {
  Form,
  IGRPCombobox,
  IGRPDialogFormFooter,
  IGRPFormDialog,
  IGRPInputText,
  IGRPMultiSelect,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { InviteUserDTO as SdkInviteUserDTO } from "@igrp/platform-access-management-client-ts";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  buildTree,
  type DepartmentWithChildren,
} from "@/features/departments/dept-tree-utils";
import {
  useDepartments,
  useRoles,
} from "@/features/departments/use-departments";
import { useServerErrorMessage } from "@/i18n/server-error";

import { useInviteUser } from "../use-users";
import type { UsersValidationTranslator } from "../user-schemas";

// TODO(i18n): drop this extension once @igrp/platform-access-management-client-ts
// with `InviteUserDTO.locale` is released.
type InviteUserDTO = SdkInviteUserDTO & { locale?: string };

const FORM_ID = "user-invite-form";

const LOCALE_OPTIONS = IGRP_LOCALES.map((value) => ({
  value,
  label: IGRP_LOCALE_NATIVE_NAMES[value],
}));

interface UserInviteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const makeFormSchema = (t: UsersValidationTranslator) =>
  z.object({
    // Empty and malformed get their own message.
    email: z
      .string()
      .trim()
      .min(1, t("emailRequired"))
      .pipe(z.email(t("emailInvalid"))),
    departmentCode: z.string().min(1, t("departmentRequired")),
    roleCodes: z.array(z.string()).min(1, t("rolesRequired")),
    locale: z.enum(IGRP_LOCALES),
  });

type FormSchema = z.infer<ReturnType<typeof makeFormSchema>>;

export function UserInviteDialog({
  open,
  onOpenChange,
}: UserInviteDialogProps) {
  const { igrpToast } = useIGRPToast();
  const t = useTranslations("users.invite.form");
  const serverError = useServerErrorMessage();
  const tv = useTranslations("users.validation");
  const formSchema = useMemo(() => makeFormSchema(tv), [tv]);
  // FR-28: the invitee language defaults to the inviter's current locale.
  const currentLocale = useLocale();

  const { mutate: userInvite, isPending: isInviting } = useInviteUser();

  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    mode: "onTouched",
    defaultValues: {
      email: "",
      departmentCode: "",
      roleCodes: [] as string[],
      locale: currentLocale,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        email: "",
        departmentCode: "",
        roleCodes: [] as string[],
        locale: currentLocale,
      });
    }
  }, [open, form, currentLocale]);

  const departmentCode = form.watch("departmentCode");

  const {
    data: depts,
    isLoading: deptLoading,
    error: deptError,
  } = useDepartments();
  const {
    data: roles,
    error: rolesError,
    isLoading: rolesLoading,
  } = useRoles(departmentCode || "");

  // A new department has other roles: drop the picks it does not offer.
  useEffect(() => {
    if (!roles) return;
    const picked = form.getValues("roleCodes");
    const kept = picked.filter((c) => roles.some((r) => r.code === c));
    if (kept.length !== picked.length) form.setValue("roleCodes", kept);
  }, [roles, form]);

  // Parent first, each child indented under it (the combobox's `depth`).
  const deptOptions = useMemo(() => {
    const out: { value: string; label: string; depth: number }[] = [];
    const walk = (nodes: DepartmentWithChildren[], depth: number) => {
      for (const d of nodes) {
        out.push({ value: d.code, label: d.name ?? d.code, depth });
        walk(d.children ?? [], depth + 1);
      }
    };
    walk(buildTree(depts), 0);
    // A parentCode cycle has no root in the tree: keep those departments, unindented.
    const seen = new Set(out.map((o) => o.value));
    for (const d of depts ?? []) {
      if (!seen.has(d.code))
        out.push({ value: d.code, label: d.name ?? d.code, depth: 0 });
    }
    return out;
  }, [depts]);
  const roleOptions = useMemo(
    () =>
      (roles ?? []).map((r) => ({ value: r.code, label: r.name ?? r.code })),
    [roles],
  );

  const onSubmit = (values: FormSchema) => {
    const { email, departmentCode, roleCodes, locale } = values;

    const userPayload: InviteUserDTO = {
      email: email.trim(),
      departmentCode,
      roles: roleCodes,
      locale,
    };

    userInvite(
      { user: userPayload },
      {
        onSuccess: (result) => {
          if (!result.success) {
            igrpToast({
              id: "users.invite",
              type: "error",
              title: t("toasts.inviteFailed"),
              description: serverError(result.error),
            });
            return;
          }
          igrpToast({
            id: "users.invite",
            type: "success",
            title: t("toasts.inviteSent"),
          });
          form.reset({
            email: "",
            departmentCode: "",
            roleCodes: [] as string[],
            locale: currentLocale,
          });
          onOpenChange(false);
        },
        onError: (error) => {
          const message =
            error instanceof Error
              ? serverError(error.message)
              : t("toasts.inviteFailedWithReason", { reason: String(error) });
          igrpToast({
            id: "users.invite",
            type: "error",
            title: t("toasts.inviteFailed"),
            description: message,
          });
        },
      },
    );
  };
  const rolesHelper = !departmentCode
    ? t("rolesPickDepartment")
    : !rolesLoading && roles?.length === 0
      ? t("rolesNoneInDepartment")
      : undefined;

  return (
    <IGRPFormDialog
      size="md"
      open={open}
      onOpenChange={onOpenChange}
      title={t("title")}
      description={t("description")}
      dirtyGuard
      dirty={form.formState.isDirty}
      footer={
        <IGRPDialogFormFooter
          form={FORM_ID}
          submitLabel={t("submit")}
          pendingLabel={t("submitting")}
          pending={isInviting}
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
            name="email"
            type="email"
            label={t("emailLabel")}
            placeholder={t("emailPlaceholder")}
            required
            autoComplete="off"
          />
          <IGRPCombobox
            name="departmentCode"
            label={t("departmentLabel")}
            placeholder={t("departmentPlaceholder")}
            searchText={t("departmentSearch")}
            options={deptOptions}
            loading={deptLoading}
            errorText={deptError?.message}
            required
          />
          <IGRPMultiSelect
            name="roleCodes"
            label={t("rolesLabel")}
            placeholder={t("selectRoles")}
            emptyLabel={t("rolesEmpty")}
            options={roleOptions}
            disabled={!departmentCode || roleOptions.length === 0}
            disabledReason={rolesHelper}
            errorText={rolesError?.message}
            required
          />
          <IGRPCombobox
            name="locale"
            label={t("localeLabel")}
            placeholder={t("localeLabel")}
            options={LOCALE_OPTIONS}
            showSearch={false}
          />
        </form>
      </Form>
    </IGRPFormDialog>
  );
}
