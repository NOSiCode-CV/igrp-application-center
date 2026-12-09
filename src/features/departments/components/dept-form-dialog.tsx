"use client";

import { useEffect, useMemo, useRef } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  IGRPDialogFormFooter,
  IGRPFormDialog,
  IGRPInputText,
  IGRPTextarea,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { useServerErrorMessage } from "@/i18n/server-error";
import { useStatusOptions } from "@/i18n/status";
import { statusSchema } from "@/schemas/global";

import {
  type DepartmentArgs,
  makeDepartmentSchema,
  normalizeDepartment,
} from "../dept-schemas";
import { useCreateDepartment, useUpdateDepartment } from "../use-departments";

interface DepartmentCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department: DepartmentDTO | null;
  parent?: DepartmentDTO | null;
}

const FORM_ID = "department-form";
const PARENT_ID = "department-form-parent";

const defaultValues = {
  name: "",
  code: "",
  description: "",
  status: statusSchema.enum.ACTIVE,
  parentCode: "",
};

export function DepartmentFormDialog({
  open,
  onOpenChange,
  department,
  parent,
}: DepartmentCreateDialogProps) {
  const t = useTranslations("departments.form");
  const serverError = useServerErrorMessage();
  const tv = useTranslations("departments.validation");
  const statusOptions = useStatusOptions();
  const departmentSchema = useMemo(() => makeDepartmentSchema(tv), [tv]);
  const { igrpToast } = useIGRPToast();
  const addAnother = useRef(false);
  const { mutateAsync: createDepartment, isPending: isCreating } =
    useCreateDepartment();
  const { mutateAsync: updateDepartment, isPending: isUpdating } =
    useUpdateDepartment();

  const form = useForm<DepartmentArgs>({
    resolver: zodResolver(departmentSchema),
    defaultValues: defaultValues,
    mode: "onTouched",
  });

  useEffect(() => {
    if (!open) return;

    if (department) {
      form.reset({
        name: department.name ?? "",
        code: department.code ?? "",
        description: department.description ?? "",
        status: department.status ?? statusSchema.enum.ACTIVE,
        parentCode: department.parentCode ?? "",
      });
    } else {
      form.reset({
        ...defaultValues,
        parentCode: parent?.code ?? "",
      });
    }
  }, [open, department, parent, form]);

  useEffect(() => {
    if (!open) {
      form.reset(defaultValues);
      form.clearErrors();
    }
  }, [open, form]);

  // Suggest a code from the name's initials while typing, until the user edits the code.
  const suggestCode = (name: string) => {
    if (department || form.getFieldState("code").isDirty) return;
    const raw = name.trim();
    if (!raw) return;
    const ignoreWords = ["do", "da", "de", "dos", "das", "e", "o", "a"];
    const code = raw
      .split(/\s+/)
      .filter((word) => !ignoreWords.includes(word.toLowerCase()))
      .map((word) => word.charAt(0).toUpperCase())
      .join("")
      .slice(0, 30);
    form.setValue("code", code, { shouldValidate: true, shouldDirty: false });
  };

  const isLoading = isCreating || isUpdating;

  const onSubmit = async (values: DepartmentArgs) => {
    const stayOpen = addAnother.current;
    addAnother.current = false;
    const payload = normalizeDepartment(values);

    try {
      if (department) {
        const result = await updateDepartment({
          code: department.code,
          data: payload,
        });
        if (!result.success) {
          throw new Error(result.error);
        }
      } else {
        const result = await createDepartment(payload);
        if (!result.success) {
          throw new Error(result.error);
        }
      }

      igrpToast({
        id: department ? "departments.update" : "departments.create",
        type: "success",
        title: department ? t("toast.updated") : t("toast.created"),
      });

      if (stayOpen) {
        form.reset({ ...defaultValues, parentCode: parent?.code ?? "" });
      } else {
        onOpenChange(false);
        form.reset();
      }
    } catch (error) {
      igrpToast({
        id: department ? "departments.update" : "departments.create",
        type: "error",
        title: department
          ? t("toast.updateErrorTitle")
          : t("toast.createErrorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("toast.unknownError"),
      });
    }
  };

  const isSubDepartment = Boolean(parent?.code);
  const parentName = parent?.name || parent?.code || "";

  const title = department
    ? t("titleEdit")
    : isSubDepartment
      ? t("titleCreateSub", { parent: parentName })
      : t("titleCreate");

  return (
    <IGRPFormDialog
      size="md"
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={t("dialogDescription")}
      dirtyGuard
      dirty={form.formState.isDirty}
      footer={
        <IGRPDialogFormFooter
          form={FORM_ID}
          submitLabel={department ? t("submitEdit") : t("submitCreate")}
          pending={isLoading}
          onSubmitAndAddAnother={
            department
              ? undefined
              : () => {
                  addAnother.current = true;
                }
          }
          submitAndAddAnotherLabel={t("submitAndAddAnother")}
        />
      }
    >
      <Form {...form}>
        <form
          id={FORM_ID}
          noValidate
          onSubmit={form.handleSubmit(onSubmit, () => {
            // An invalid add-another must not leak into the next plain submit.
            addAnother.current = false;
          })}
          className="flex flex-col gap-4"
        >
          <IGRPInputText
            name="name"
            label={t("name")}
            placeholder={t("namePlaceholder")}
            required
            disabled={isLoading}
            autoComplete="off"
            onChange={(e) => suggestCode(e.target.value)}
          />
          <IGRPInputText
            name="code"
            label={t("code")}
            placeholder={t("codePlaceholder")}
            required
            disabled={isLoading || !!department}
            autoComplete="off"
            onFocus={() => form.trigger("code")}
          />
          <IGRPTextarea
            name="description"
            label={t("description")}
            placeholder={t("descriptionPlaceholder")}
            rows={2}
            disabled={isLoading}
          />
          // shortcut: IGRPInputText shows the form value (the code), not its
          value prop; Label + Input until the DS has a read-only display field.
          {isSubDepartment && (
            <div className="flex flex-col gap-2">
              <Label htmlFor={PARENT_ID}>{t("parent")}</Label>
              <Input id={PARENT_ID} value={parentName} disabled readOnly />
            </div>
          )}
          {department && (
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("status")}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full truncate">
                        <SelectValue placeholder={t("statusPlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {statusOptions.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </form>
      </Form>
    </IGRPFormDialog>
  );
}
