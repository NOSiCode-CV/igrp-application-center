"use client";

import type { DialogAction, DialogState } from "../dept-dialog-state";
import { descendantsOf } from "../dept-tree-utils";
import { useDepartments } from "../use-departments";
import { DepartmentDeleteDialog } from "./dept-delete-dialog";
import { DepartmentFormDialog } from "./dept-form-dialog";
import { ManageAppsModal } from "./modal/manage-apps-modal";

interface Props {
  state: DialogState;
  dispatch(action: DialogAction): void;
  selectedCode: string;
  selectedName: string;
}

export function DepartmentDialogs({
  state,
  dispatch,
  selectedCode,
  selectedName,
}: Props) {
  const { data: depts } = useDepartments();
  const close = () => dispatch({ type: "close" });

  return (
    <>
      <DepartmentFormDialog
        open={state.kind === "create" || state.kind === "edit"}
        onOpenChange={(open) => !open && close()}
        department={state.kind === "edit" ? state.dept : null}
        parent={state.kind === "create" ? state.parent : null}
      />

      {state.kind === "delete" && (
        <DepartmentDeleteDialog
          open
          onOpenChange={(open) => !open && close()}
          deptToDelete={state.dept}
          descendants={descendantsOf(state.dept.code, depts ?? [])}
        />
      )}

      <ManageAppsModal
        departmentCode={selectedCode}
        departmentName={selectedName}
        open={state.kind === "manageApps"}
        onOpenChange={(open) => !open && close()}
      />
    </>
  );
}
