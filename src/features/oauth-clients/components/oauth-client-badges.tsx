import {
  Badge,
  cn,
  IGRPStatusBadge,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { getClientKind } from "../lib/oauth-client-utils";

export function ClientKindBadge({
  grantTypes,
}: {
  grantTypes: readonly string[];
}) {
  const t = useTranslations("oauthClients");
  const kind = getClientKind(grantTypes);
  return (
    <Badge
      variant="secondary"
      className={cn(
        kind === "web"
          ? "bg-info-subtle text-info-subtle-foreground"
          : "bg-primary-subtle text-primary-subtle-foreground",
      )}
    >
      {t(`kind.${kind}`)}
    </Badge>
  );
}

export function ActiveBadge({
  active,
  feminine,
}: {
  active: boolean;
  feminine?: boolean;
}) {
  const t = useTranslations("oauthClients.badge");
  const label = active
    ? feminine
      ? t("activeFeminine")
      : t("active")
    : feminine
      ? t("inactiveFeminine")
      : t("inactive");
  return (
    <IGRPStatusBadge
      status={active ? "active" : "inactive"}
      label={label}
      gender={feminine ? "f" : "m"}
    />
  );
}
