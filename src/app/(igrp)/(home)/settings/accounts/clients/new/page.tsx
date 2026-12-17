import type { Metadata } from "next";

import { igrpAssertAuthorize } from "@igrp/framework-next";
import { IGRPPageBreadcrumbs } from "@igrp/framework-next-ui";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getTranslations } from "next-intl/server";

import { OAuthClientCreate } from "@/features/oauth-clients/components/oauth-client-create";
import { prefetchOAuthClientCreate } from "@/features/oauth-clients/prefetch";
import { CLIENT_CREATE_PERMISSION, ROUTES } from "@/lib/constants";
import { getQueryClient } from "@/providers/query-client.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("oauthClients.meta");
  return { title: t("newTitle") };
}

export default async function NewOAuthClientPage() {
  // Refuse before any data is fetched; the AM API enforces the same permission.
  await igrpAssertAuthorize(CLIENT_CREATE_PERMISSION);

  const queryClient = getQueryClient();
  await prefetchOAuthClientCreate(queryClient);
  const t = await getTranslations("oauthClients.detail");
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <IGRPPageBreadcrumbs
        items={[
          { label: t("breadcrumbSettings"), href: "/settings" },
          { label: t("breadcrumbAccounts"), href: ROUTES.OAUTH_CLIENTS },
          { label: t("breadcrumbClients"), href: ROUTES.OAUTH_CLIENTS },
          { label: t("breadcrumbNew"), href: ROUTES.OAUTH_CLIENT_NEW },
        ]}
      />
      <OAuthClientCreate />
    </HydrationBoundary>
  );
}
