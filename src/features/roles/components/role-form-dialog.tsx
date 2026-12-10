import { useEffect, useMemo } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  IGRPDialogFormFooter,
  IGRPFormDialog,
  IGRPIcon,
  IGRPInputText,
  IGRPSelect,
  IGRPTextarea,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import {
  useCreateRole,
  useDepartments,
  useUpdateRole,
} from "@/features/departments/use-departments";
import { useServerErrorMessage } from "@/i18n/server-error";
import { useStatusOptions } from "@/i18n/status";
import { statusSchema } from "@/schemas/global";

import {
  type CreateRoleArgs,
  makeRoleSchemas,
  normalizeRole,
  type RoleArgs,
  type UpdateRoleArgs,
} from "../role-schemas";

const FORM_ID = "role-form";

const emptyRoleValues = {
  name: "",
  description: null,
  parentCode: "",
  code: "",
  status: statusSchema.enum.ACTIVE,
} satisfies Omit<CreateRoleArgs, "departmentCode">;

interface RoleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departmentCode: string;
  role?: RoleArgs;
  parentRoleName?: string | null;
  roles?: RoleArgs[];
}

export function RoleFormDialog({
  open,
  onOpenChange,
  departmentCode,
  role,
  parentRoleName,
}: RoleFormDialogProps) {
  const t = useTranslations("roles.form");
  const serverError = useServerErrorMessage();
  const tv = useTranslations("roles.validation");
  const statusOptions = useStatusOptions();
  const { createRoleSchema, updateRoleSchema } = useMemo(
    () => makeRoleSchemas(tv),
    [tv],
  );
  const { mutateAsync: createRole, isPending: isCreating } = useCreateRole();
  const { mutateAsync: updateRole, isPending: isUpdating } = useUpdateRole();

  const { igrpToast } = useIGRPToast();
  const { data: departments } = useDepartments();
  const departmentName =
    departments?.find((d) => d.code === departmentCode)?.name ?? departmentCode;
  const isEdit = !!role;
  const isSubRole = !!parentRoleName;

  const form = useForm<CreateRoleArgs>({
    mode: "onTouched",
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      ...emptyRoleValues,
      departmentCode: departmentCode ?? "",
    },
  });

  useEffect(() => {
    if (!open) return;

    if (role) {
      form.reset({
        name: role.name ?? "",
        description: role.description ?? null,
        departmentCode: departmentCode ?? "",
        parentCode: role.parentCode ?? null,
        code: role.code ?? "",
        status: role.status ?? statusSchema.enum.ACTIVE,
      } as CreateRoleArgs);
    } else {
      form.reset({
        name: "",
        description: null,
        departmentCode: departmentCode ?? "",
        parentCode: parentRoleName ?? "",
        code: "",
        status: statusSchema.enum.ACTIVE,
      } as CreateRoleArgs);
    }
  }, [open, role, parentRoleName, departmentCode, form]);

  const isLoading = isCreating || isUpdating || form.formState.isSubmitting;

  const onSubmit = async (values: CreateRoleArgs) => {
    try {
      if (isEdit && role) {
        const parsed = updateRoleSchema.parse({
          ...values,
        } as UpdateRoleArgs);

        const payload = normalizeRole(parsed as RoleArgs);

        const result = await updateRole({
          departmentCode: role.departmentCode,
          roleCode: role.code,
          role: payload,
        });

        if (!result.success) {
          throw new Error(result.error);
        }

        igrpToast({
          id: "roles.update",
          type: "success",
          title: t("toast.updatedTitle"),
        });
      } else {
        const payload = normalizeRole(values);
        const result = await createRole({ departmentCode, role: payload });

        if (!result.success) {
          throw new Error(result.error);
        }

        igrpToast({
          id: "roles.create",
          type: "success",
          title: t("toast.createdTitle"),
        });
      }

      form.reset({
        ...emptyRoleValues,
        departmentCode: departmentCode ?? "",
      });
      onOpenChange(false);
    } catch (error) {
      console.error("Falha ao adicionar perfil:", error);
      igrpToast({
        id: isEdit ? "roles.update" : "roles.create",
        type: "error",
        title: t("toast.errorTitle"),
        description: t("toast.errorDescription", {
          error:
            error instanceof Error ? serverError(error.message) : String(error),
        }),
      });
    }
  };

  return (
    <IGRPFormDialog
      size="md"
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t("titleEdit") : t("titleCreate")}
      description={t("description", { department: departmentName })}
      dirtyGuard
      dirty={form.formState.isDirty}
      footer={
        <IGRPDialogFormFooter
          form={FORM_ID}
          submitLabel={isEdit ? t("save") : t("create")}
          pending={isLoading}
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
          {isSubRole && (
            <div className="p-3 rounded-md bg-muted/50 border text-sm text-muted-foreground flex items-center gap-2">
              <IGRPIcon iconName="Info" aria-hidden className="size-4" />
              <span>
                {t.rich("subRoleOf", {
                  parent: parentRoleName,
                  strong: (chunks) => (
                    <strong className="text-foreground">{chunks}</strong>
                  ),
                })}
              </span>
            </div>
          )}
          <IGRPInputText
            name="name"
            label={t("name")}
            placeholder={t("namePlaceholder")}
            required
            disabled={isLoading}
            autoComplete="off"
          />
          <IGRPInputText
            name="code"
            label={t("code")}
            placeholder={t("codePlaceholder")}
            helperText={t("codeHelp")}
            disabledReason={isEdit ? t("codeLocked") : undefined}
            required
            disabled={isLoading || isEdit}
            autoComplete="off"
          />
          <IGRPTextarea
            name="description"
            label={t("description")}
            placeholder={t("descriptionPlaceholder")}
            rows={2}
            disabled={isLoading}
          />
          <IGRPSelect
            name="status"
            label={t("status")}
            placeholder={t("statusPlaceholder")}
            options={statusOptions}
            disabled={isLoading}
          />
        </form>
      </Form>
    </IGRPFormDialog>
  );
}
