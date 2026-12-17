import type { Metadata } from "next";

import { igrpAssertAuthorize } from "@igrp/framework-next";
import { IGRPPageBreadcrumbs } from "@igrp/framework-next-ui";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getTranslations } from "next-intl/server";

import { ServiceAccountAccess } from "@/features/service-accounts/components/service-account-access";
import { ServiceAccountDetail } from "@/features/service-accounts/components/service-account-detail";
import {
  getServiceAccountCached,
  prefetchServiceAccount,
} from "@/features/service-accounts/prefetch";
import { CLIENT_VIEW_PERMISSION, ROUTES } from "@/lib/constants";
import { getQueryClient } from "@/providers/query-client.server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const t = await getTranslations("serviceAccounts.meta");
  const result = await getServiceAccountCached(id);
  const name = result.success ? result.data.name : t("detailFallback");
  return { title: t("detailTitle", { name }) };
}

export default async function ServiceAccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Refuse before any data is fetched; the AM API enforces the same permission.
  await igrpAssertAuthorize(CLIENT_VIEW_PERMISSION);

  const { id } = await params;
  const queryClient = getQueryClient();
  await prefetchServiceAccount(queryClient, id);
  const t = await getTranslations("serviceAccounts");
  const result = await getServiceAccountCached(id);
  const name = result.success ? result.data.name : t("meta.detailFallback");
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <IGRPPageBreadcrumbs
        items={[
          { label: t("detail.breadcrumbSettings"), href: "/settings" },
          {
            label: t("detail.breadcrumbAccounts"),
            href: ROUTES.SERVICE_ACCOUNTS,
          },
          {
            label: t("detail.breadcrumbServices"),
            href: ROUTES.SERVICE_ACCOUNTS,
          },
          { label: name, href: `${ROUTES.SERVICE_ACCOUNTS}/${id}` },
        ]}
      />
      <ServiceAccountDetail id={id} main={<ServiceAccountAccess id={id} />} />
    </HydrationBoundary>
  );
}
