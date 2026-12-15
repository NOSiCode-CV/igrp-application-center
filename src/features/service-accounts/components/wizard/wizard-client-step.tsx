"use client";

import {
  type Dispatch,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useState,
} from "react";

import {
  IGRPCombobox,
  IGRPInlineError,
  Label,
  RadioGroup,
  RadioGroupItem,
} from "@igrp/igrp-framework-react-design-system";
import type { OAuthClientDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import type { WizardAction, WizardState } from "../../lib/wizard-state";

export function WizardClientStep({
  state,
  dispatch,
  available,
  loadFailed,
  onRetry,
  mode,
  onModeChange,
  newClientForm,
  onDirtyChange,
  nextRef,
}: {
  state: WizardState;
  dispatch: Dispatch<WizardAction>;
  available: readonly OAuthClientDTO[];
  /** The client or account list failed to load: say so instead of "none". */
  loadFailed: boolean;
  onRetry: () => Promise<unknown>;
  mode: "existing" | "new";
  onModeChange: (mode: "existing" | "new") => void;
  newClientForm: ReactNode;
  /** A client picked here but not yet confirmed with Continuar. */
  onDirtyChange?: (dirty: boolean) => void;
  /** The wizard's Continuar runs whatever the current step puts here. */
  nextRef: RefObject<(() => void | Promise<void>) | null>;
}) {
  const t = useTranslations("serviceAccounts");
  const id = useId();
  const initial =
    state.client?.kind === "existing" ? state.client.oauthClientId : undefined;
  const [oauthClientId, setOAuthClientId] = useState(initial);
  const clientOptions = available.map((c) => ({
    value: c.id,
    label: c.clientName ? `${c.clientName} — ${c.clientId}` : c.clientId,
  }));
  const [tried, setTried] = useState(false);
  const dirty = oauthClientId !== initial;
  useEffect(() => {
    nextRef.current = () => {
      if (!oauthClientId) return setTried(true);
      dispatch({
        type: "chooseClient",
        client: { kind: "existing", oauthClientId },
      });
    };
  });
  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  return (
    <div className="flex flex-col gap-6">
      <RadioGroup
        aria-label={t("shared.oauthClient")}
        value={mode}
        onValueChange={(value) => onModeChange(value as "existing" | "new")}
        className="flex flex-col gap-3"
      >
        <div className="flex items-center gap-2">
          <RadioGroupItem value="existing" id={`${id}-mode-existing`} />
          <Label htmlFor={`${id}-mode-existing`} className="cursor-pointer">
            {t("clientStep.modeExisting")}
          </Label>
        </div>
        <div className="flex items-start gap-2">
          <RadioGroupItem
            value="new"
            id={`${id}-mode-new`}
            aria-describedby={`${id}-mode-new-help`}
            className="mt-0.5"
          />
          <span className="flex flex-col gap-0.5">
            <Label htmlFor={`${id}-mode-new`} className="cursor-pointer">
              {t("clientStep.modeNew")}
            </Label>
            <span
              id={`${id}-mode-new-help`}
              className="text-sm text-muted-foreground"
            >
              {t("clientStep.modeNewHelp")}
            </span>
          </span>
        </div>
      </RadioGroup>

      {mode === "existing" ? (
        loadFailed ? (
          <IGRPInlineError
            title={t("clientStep.loadError")}
            message={t("clientStep.loadErrorHint")}
            onRetry={onRetry}
          />
        ) : (
          <div className="flex flex-col gap-1.5">
            <IGRPCombobox
              id={`${id}-client`}
              label={t("shared.oauthClient")}
              labelClassName="sr-only"
              variant="single"
              showSearch={clientOptions.length >= 6}
              options={clientOptions}
              value={oauthClientId ?? ""}
              onChange={(v) =>
                setOAuthClientId(typeof v === "string" && v ? v : undefined)
              }
              placeholder={t("clientStep.placeholder")}
              searchText={t("clientStep.search")}
              selectLabel={t("clientStep.empty")}
            />
            {available.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("clientStep.noneReason")}
              </p>
            ) : tried && !oauthClientId ? (
              <p role="alert" className="text-sm text-destructive">
                {t("clientStep.pickRequired")}
              </p>
            ) : null}
          </div>
        )
      ) : (
        newClientForm
      )}
    </div>
  );
}
