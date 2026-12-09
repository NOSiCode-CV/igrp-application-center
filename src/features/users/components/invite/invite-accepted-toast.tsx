"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { useIGRPToast } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

/** Shows the «Convite aceite» toast after the accept flow reloads the home page. */
export function InviteAcceptedToast(): null {
  const t = useTranslations("users.invite.accept.toasts");
  const { igrpToast } = useIGRPToast();
  const params = useSearchParams();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || params.get("convite") !== "aceite") return;
    done.current = true; // StrictMode runs effects twice
    igrpToast({
      type: "success",
      id: "invite.accepted",
      title: t("accepted"),
      description: t("acceptedDescription"),
    });
    const rest = new URLSearchParams(params);
    rest.delete("convite");
    const qs = rest.toString();
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (qs ? `?${qs}` : ""),
    );
  }, [params, igrpToast, t]);

  return null;
}
