"use client";

import { IGRPTemplateImage, useIGRPBranding } from "@igrp/framework-next-ui";
import { IGRPBrandLockup } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

/** The Brand's wide logo on public invite pages (spec §2); the platform mark when unset. */
export function InviteBrandLogo() {
  const t = useTranslations("branding");
  const wide = useIGRPBranding()?.logos.wide;
  if (!wide) return <IGRPBrandLockup appName="Horizon" />;
  const size = { width: wide.width ?? 160, height: wide.height ?? 48 };
  return (
    <>
      <IGRPTemplateImage
        src={wide.light}
        fallback={null}
        alt={t("logoAlt")}
        {...size}
        className={
          wide.dark
            ? "h-auto max-h-20 w-auto dark:hidden"
            : "h-auto max-h-20 w-auto"
        }
      />
      {wide.dark && (
        <IGRPTemplateImage
          src={wide.dark}
          fallback={null}
          alt={t("logoAlt")}
          {...size}
          className="hidden h-auto max-h-20 w-auto dark:block"
        />
      )}
    </>
  );
}
