"use client";

import { useState } from "react";

import {
  IGRPInlineError,
  IGRPListToolbarSearch,
  IGRPLoadingState,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import {
  useCurrentUserDepartments,
  useUserDepartments,
} from "@/features/users/use-users";

import { buildTree, filterTree } from "../dept-tree-utils";
import DepartmentTreeItemSimple from "./dept-list-simple-tree";

export function DepartmentListSimple({ user }: { user?: IGRPUserDTO }) {
  const t = useTranslations("departments.simple");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedDepts, setExpandedDepts] = useState<Set<string>>(new Set());

  const {
    data: currentUserDepts,
    isLoading: isLoadingMyDeps,
    error: errorMyDeps,
    refetch: refetchMyDeps,
  } = useCurrentUserDepartments({ enabled: !user });
  const {
    data: userDepts,
    isLoading,
    error,
    refetch,
  } = useUserDepartments(user?.id ?? "", {
    enabled: !!user?.id,
  });

  if (isLoadingMyDeps || (isLoading && !error && !errorMyDeps)) {
    return <IGRPLoadingState label={t("loading")} showLabel />;
  }

  const failed = user ? error : errorMyDeps;
  if (failed) {
    return (
      <IGRPInlineError
        message={t("loadError")}
        onRetry={() => (user ? refetch() : refetchMyDeps())}
      />
    );
  }

  const departments = user ? userDepts : currentUserDepts;
  const departmentTree = buildTree(departments ?? []);

  const filteredTree = filterTree(departmentTree, searchTerm);

  return (
    <div className="w-full ">
      {(filteredTree.length > 0 || searchTerm) && (
        <div className="mb-4 max-w-md">
          <IGRPListToolbarSearch
            value={searchTerm}
            onValueChange={setSearchTerm}
            placeholder={t("searchPlaceholder")}
          />
        </div>
      )}

      {filteredTree.length === 0 && (
        <div className="w-full">
          <div className="text-link">
            <p className="text-sm">{t("none")}</p>
          </div>
        </div>
      )}

      <div className="overflow-y-auto">
        {filteredTree.map((dept) => (
          <DepartmentTreeItemSimple
            key={dept.code}
            // dept-list-simple-tree's local Department shape is structurally
            // compatible but nominally distinct from DepartmentDTO.
            dept={
              dept as unknown as React.ComponentProps<
                typeof DepartmentTreeItemSimple
              >["dept"]
            }
            expandedDepts={expandedDepts}
            setExpandedDepts={setExpandedDepts}
          />
        ))}
      </div>
    </div>
  );
}
