"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import {
  IGRPAuthCardLayout,
  IGRPButton,
  IGRPInlineError,
  IGRPLoadingState,
  IGRPOtpField,
  type IGRPOtpResult,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";

import {
  useCurrentUser,
  useGetUserInvitationByToken,
  useRespondUserInvitation,
  useValidateInvitationEmail,
  useValidateInvitationOtp,
} from "@/features/users/use-users";
import { useServerErrorMessage } from "@/i18n/server-error";

import { INVITE_ACCEPTED_KEY } from "./invite-accepted-toast";
import { InviteEmailStep } from "./invite-email-step";
import { InviteErrorState } from "./invite-error-state";
import {
  classifyInviteError,
  initialStep,
  inviteFlowReducer,
  type Step,
} from "./invite-flow-state";
import { InviteRejectedStep } from "./invite-rejected-step";
import {
  InviteResponseStep,
  invitationDepartmentName,
  toInvitationLike,
} from "./invite-response-step";
import {
  InviteTitleFocusContext,
  useInviteChrome,
  useInviteSteps,
} from "./use-invite-chrome";

const ERROR_KIND_BY_STEP: Partial<
  Record<Step["kind"], "invalid" | "mismatch" | "expired">
> = {
  "invalid-invitation": "invalid",
  "email-mismatch": "mismatch",
  "token-expired": "expired",
};

export function AcceptInvitePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const t = useTranslations("users.invite.accept");
  const tActions = useTranslations("common.actions");
  const serverError = useServerErrorMessage();
  const { igrpToast } = useIGRPToast();

  const { data: session, status: sessionStatus } = useSession({
    required: true,
  });

  const { data: currentUser, isLoading: isLoadingCurrentUser } = useCurrentUser(
    { enabled: sessionStatus === "authenticated" },
  );

  const {
    data: invitation,
    isLoading: isLoadingInvitation,
    error: invitationError,
    refetch: refetchInvitation,
  } = useGetUserInvitationByToken(token ?? "", {
    enabled: sessionStatus === "authenticated",
  });

  const [step, dispatch] = useReducer(inviteFlowReducer, initialStep);
  const chrome = useInviteChrome();
  const steps = useInviteSteps();
  const invitationLike = invitation ? toInvitationLike(invitation) : null;
  const dept = [invitationLike?.department ?? []].flat()[0];
  const departmentName = dept?.description || dept?.code;

  // The first screen keeps the browser's focus; every later one focuses its
  // h1 (DS autoFocusTitle, through useInviteChrome). Set while rendering, so
  // the new screen mounts with it already on.
  const [shownKind, setShownKind] = useState(step.kind);
  const [movedOn, setMovedOn] = useState(false);
  if (step.kind !== shownKind) {
    setShownKind(step.kind);
    setMovedOn(true);
  }

  const autoSubmittedEmailRef = useRef<string | null>(null);

  const validateEmail = useValidateInvitationEmail();
  const validateOtp = useValidateInvitationOtp();
  const respond = useRespondUserInvitation();

  const stepEmail = step.kind === "email-auto-submit" ? step.email : null;

  useEffect(() => {
    if (step.kind !== "bootstrapping") return;
    if (!token) {
      dispatch({ type: "bootstrap-fail" });
      return;
    }
    if (
      sessionStatus !== "authenticated" ||
      isLoadingInvitation ||
      isLoadingCurrentUser
    )
      return;

    if (invitationError || !invitation) {
      const message = (invitationError as Error | null)?.message;
      const cls = classifyInviteError(message);
      if (cls === "expired") {
        dispatch({ type: "bootstrap-expired" });
      } else if (invitationError && cls === "other") {
        // 5xx or network: the invitation may be fine, so offer a retry.
        dispatch({ type: "bootstrap-error" });
      } else {
        dispatch({ type: "bootstrap-fail" });
      }
      return;
    }

    const claimEmail = currentUser?.email ?? session?.user?.email ?? null;
    if (!claimEmail) {
      dispatch({ type: "bootstrap-ok-no-claim" });
    } else {
      dispatch({ type: "bootstrap-ok-has-email", email: claimEmail });
    }
  }, [
    step.kind,
    token,
    sessionStatus,
    isLoadingInvitation,
    isLoadingCurrentUser,
    invitationError,
    invitation,
    currentUser?.email,
    session?.user?.email,
  ]);

  const goHome = useCallback(() => window.location.assign("/"), []);

  // Refetch first, so the bootstrap reads the new result, not the old error.
  const retryLoad = useCallback(async () => {
    await refetchInvitation();
    dispatch({ type: "retry" });
  }, [refetchInvitation]);

  const handleSignOut = useCallback(() => {
    router.push("/logout");
  }, [router]);

  const dispatchEmailFailure = useCallback(
    (message: string | undefined) => {
      const cls = classifyInviteError(message);
      if (cls === "expired") {
        dispatch({ type: "token-expired" });
      } else if (cls === "mismatch") {
        dispatch({ type: "email-mismatch" });
      } else if (cls === "invalid") {
        dispatch({ type: "invitation-invalid" });
      } else {
        dispatch({
          type: "email-error",
          message: message ?? t("errors.emailValidation"),
        });
      }
    },
    [t],
  );

  const handleEmailSubmit = useCallback(
    (email: string) => {
      if (!token) return;
      validateEmail.mutate(
        { token, email },
        {
          onSuccess: (result) => {
            if (!result.success) {
              dispatchEmailFailure(result.error);
              return;
            }
            dispatch({ type: "email-validated", email });
          },
          onError: (err) => dispatchEmailFailure((err as Error).message),
        },
      );
    },
    [token, validateEmail, dispatchEmailFailure],
  );

  const handleOtpSubmit = useCallback(
    async (otpCode: string): Promise<IGRPOtpResult> => {
      if (!token) return { error: "invalid" };
      let error: string | undefined;
      try {
        const result = await validateOtp.mutateAsync({ token, otpCode });
        if (result.success) {
          dispatch({ type: "otp-validated" });
          return { ok: true };
        }
        error = result.error;
      } catch (err) {
        error = (err as Error).message;
        if (classifyInviteError(error) === "other") {
          igrpToast({
            type: "error",
            id: "invite.otp",
            title: t("toasts.otpFailed"),
            description: serverError(error),
          });
          // A rejection makes the DS go back to idle without a field error.
          throw err;
        }
      }
      const cls = classifyInviteError(error);
      if (cls === "expired") dispatch({ type: "token-expired" });
      else if (cls === "mismatch") dispatch({ type: "email-mismatch" });
      else if (cls === "invalid") dispatch({ type: "invitation-invalid" });
      return { error: "invalid" };
    },
    [token, validateOtp, t, serverError, igrpToast],
  );

  const handleResend = useCallback(async () => {
    if (step.kind !== "otp-entry" || !token) return;
    let error: string | undefined;
    try {
      const result = await validateEmail.mutateAsync({
        token,
        email: step.email,
      });
      if (result.success) return;
      error = result.error;
    } catch (err) {
      error = (err as Error).message;
    }
    const cls = classifyInviteError(error);
    if (cls === "expired") dispatch({ type: "token-expired" });
    else if (cls === "mismatch") dispatch({ type: "email-mismatch" });
    else if (cls === "invalid") dispatch({ type: "invitation-invalid" });
    if (cls === "other") {
      igrpToast({
        type: "error",
        id: "invite.resend",
        title: t("toasts.resendFailed"),
        description: serverError(error),
      });
    }
    // A rejection keeps the DS from showing «resent» and restarting the countdown.
    throw new Error(error);
  }, [step, token, validateEmail, t, serverError, igrpToast]);

  const handleChangeEmail = useCallback(
    () => dispatch({ type: "change-email" }),
    [],
  );

  const handleAccept = useCallback(() => {
    if (!token || !invitation) return;
    respond.mutate(
      { response: { accept: true, observation: "Convite aceite" }, token },
      {
        onSuccess: (result) => {
          if (!result.success) {
            igrpToast({
              type: "error",
              id: "invite.accept",
              title: t("toasts.acceptFailed"),
              description: serverError(result.error),
            });
            return;
          }
          // The home toast names the department (board T21 «Já tem acesso a …»).
          const department = invitationDepartmentName(
            toInvitationLike(invitation),
          );
          if (department) {
            sessionStorage.setItem(INVITE_ACCEPTED_KEY, department);
          }
          window.location.assign("/?convite=aceite");
        },
        onError: (err) =>
          igrpToast({
            type: "error",
            id: "invite.accept",
            title: t("toasts.acceptFailed"),
            description: serverError((err as Error).message),
          }),
      },
    );
  }, [token, invitation, respond, t, serverError, igrpToast]);

  const handleReject = useCallback(() => {
    if (!token || !invitation) return;
    respond.mutate(
      { response: { accept: false, observation: "Convite rejeitado" }, token },
      {
        onSuccess: (result) => {
          if (!result.success) {
            igrpToast({
              type: "error",
              id: "invite.reject",
              title: t("toasts.rejectFailed"),
              description: serverError(result.error),
            });
            return;
          }
          dispatch({ type: "rejected" });
        },
        onError: (err) =>
          igrpToast({
            type: "error",
            id: "invite.reject",
            title: t("toasts.rejectFailed"),
            description: serverError((err as Error).message),
          }),
      },
    );
  }, [token, invitation, respond, t, serverError, igrpToast]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: validateEmail mutation ref is stable
  useEffect(() => {
    if (
      !stepEmail ||
      !token ||
      validateEmail.isPending ||
      validateEmail.isSuccess
    )
      return;
    if (autoSubmittedEmailRef.current === stepEmail) return;
    autoSubmittedEmailRef.current = stepEmail;
    validateEmail.mutate(
      { token, email: stepEmail },
      {
        onSuccess: (result) => {
          if (!result.success) {
            const cls = classifyInviteError(result.error);
            if (cls === "expired") {
              dispatch({ type: "token-expired" });
              return;
            }
            if (cls === "invalid") {
              dispatch({ type: "invitation-invalid" });
              return;
            }
            igrpToast({
              type: "error",
              id: "invite.auto-verify",
              title: t("toasts.autoVerifyFailed"),
              description: result.error
                ? serverError(result.error)
                : t("toasts.autoVerifyMismatch"),
            });
            dispatch({ type: "auto-submit-failed" });
            return;
          }
          dispatch({ type: "email-validated", email: stepEmail });
        },
        onError: (err) => {
          const message = (err as Error).message;
          const cls = classifyInviteError(message);
          if (cls === "expired") {
            dispatch({ type: "token-expired" });
            return;
          }
          if (cls === "invalid") {
            dispatch({ type: "invitation-invalid" });
            return;
          }
          igrpToast({
            type: "error",
            id: "invite.auto-verify",
            title: t("toasts.autoVerifyFailed"),
            description: message ?? t("toasts.autoVerifyUnavailable"),
          });
          dispatch({ type: "auto-submit-failed" });
        },
      },
    );
  }, [stepEmail, token]);

  // The error state owns its own card, so it renders outside the shell.
  const errorKind =
    ERROR_KIND_BY_STEP[step.kind] ??
    (step.kind === "response" && !invitation && !isLoadingInvitation
      ? "invalid"
      : undefined);

  const loadingLabel =
    step.kind === "bootstrapping"
      ? t("loading.validatingInvite")
      : step.kind === "email-auto-submit"
        ? t("loading.validatingEmail")
        : step.kind === "response" && isLoadingInvitation
          ? t("loading.loadingInvite")
          : null;

  let content: React.ReactNode = null;
  if (errorKind) {
    content = (
      <InviteErrorState
        kind={errorKind}
        signedInEmail={currentUser?.email ?? session?.user?.email ?? undefined}
        onBackHome={goHome}
        onSignOut={handleSignOut}
      />
    );
  } else if (step.kind === "load-failed") {
    content = (
      <IGRPAuthCardLayout
        {...chrome}
        autoFocusTitle={movedOn}
        title={t("errorStates.unavailable.title")}
        footer={
          <IGRPButton variant="ghost" onClick={goHome}>
            {tActions("backHome")}
          </IGRPButton>
        }
      >
        <IGRPInlineError
          message={t("errorStates.unavailable.description")}
          onRetry={retryLoad}
        />
      </IGRPAuthCardLayout>
    );
  } else if (loadingLabel) {
    content = (
      <IGRPAuthCardLayout
        {...chrome}
        autoFocusTitle={movedOn}
        title={loadingLabel}
        steps={steps}
        current={step.kind === "response" ? "accept" : "email"}
      >
        <IGRPLoadingState label={loadingLabel} />
      </IGRPAuthCardLayout>
    );
  } else if (step.kind === "email-entry") {
    content = (
      <InviteEmailStep
        defaultEmail={currentUser?.email ?? session?.user?.email ?? undefined}
        department={departmentName}
        error={step.error}
        isSubmitting={validateEmail.isPending}
        onSubmit={handleEmailSubmit}
      />
    );
  } else if (step.kind === "otp-entry") {
    content = (
      <IGRPOtpField
        {...chrome}
        autoFocusTitle={movedOn}
        destination={step.email}
        onSubmit={handleOtpSubmit}
        onResend={handleResend}
        onSwitchAccount={handleChangeEmail}
      />
    );
  } else if (step.kind === "response" && invitationLike) {
    content = (
      <InviteResponseStep
        invitation={invitationLike}
        isSubmitting={respond.isPending}
        onAccept={handleAccept}
        onReject={handleReject}
      />
    );
  } else if (step.kind === "rejected") {
    content = (
      <InviteRejectedStep
        onBackHome={goHome}
        department={
          invitationLike ? invitationDepartmentName(invitationLike) : undefined
        }
      />
    );
  }

  return (
    <InviteTitleFocusContext value={movedOn}>{content}</InviteTitleFocusContext>
  );
}
