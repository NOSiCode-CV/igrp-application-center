"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  IGRPAuthCardLayout,
  IGRPLoadingState,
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

import { InviteCardShell } from "./invite-card-shell";
import { InviteEmailStep } from "./invite-email-step";
import { InviteErrorState } from "./invite-error-state";
import {
  classifyInviteError,
  initialStep,
  inviteFlowReducer,
  RESEND_COOLDOWN_MS,
  type Step,
} from "./invite-flow-state";
import { InviteOtpStep } from "./invite-otp-step";
import { InviteRejectedStep } from "./invite-rejected-step";
import { InviteResponseStep, toInvitationLike } from "./invite-response-step";
import { useInviteChrome, useInviteSteps } from "./use-invite-chrome";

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
  } = useGetUserInvitationByToken(token ?? "", {
    enabled: sessionStatus === "authenticated",
  });

  const [step, dispatch] = useReducer(inviteFlowReducer, initialStep);
  const chrome = useInviteChrome();
  const steps = useInviteSteps();
  const invitationLike = invitation ? toInvitationLike(invitation) : null;
  const dept = [invitationLike?.department ?? []].flat()[0];
  const departmentName = dept?.description || dept?.code;

  const rootRef = useRef<HTMLDivElement>(null);
  const firstStepRef = useRef(true);
  // shortcut: o DS não foca o h1 ao mudar de passo, mudar quando IGRPAuthCardLayout tiver autoFocusTitle
  // biome-ignore lint/correctness/useExhaustiveDependencies: step.kind is the trigger
  useEffect(() => {
    if (firstStepRef.current) {
      firstStepRef.current = false;
      return;
    }
    const h1 = rootRef.current?.querySelector("h1");
    if (!h1) return;
    h1.tabIndex = -1;
    h1.focus();
  }, [step.kind]);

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
      if (classifyInviteError(message) === "expired") {
        dispatch({ type: "bootstrap-expired", message });
      } else {
        dispatch({ type: "bootstrap-fail", message });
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

  const handleSignOut = useCallback(() => {
    router.push("/logout");
  }, [router]);

  const dispatchEmailFailure = useCallback(
    (message: string | undefined) => {
      const cls = classifyInviteError(message);
      if (cls === "expired") {
        dispatch({ type: "token-expired", message });
      } else if (cls === "mismatch") {
        dispatch({ type: "email-mismatch", message });
      } else if (cls === "invalid") {
        dispatch({ type: "invitation-invalid", message });
      } else {
        dispatch({
          type: "email-error",
          message: message ?? t("errors.emailValidation"),
        });
      }
    },
    [t],
  );

  const dispatchOtpFailure = useCallback(
    (message: string | undefined) => {
      const cls = classifyInviteError(message);
      if (cls === "expired") {
        dispatch({ type: "token-expired", message });
      } else if (cls === "mismatch") {
        dispatch({ type: "email-mismatch", message });
      } else if (cls === "invalid") {
        dispatch({ type: "invitation-invalid", message });
      } else {
        dispatch({
          type: "otp-error",
          message: message ?? t("errors.invalidCode"),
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
    (otpCode: string) => {
      if (!token) return;
      validateOtp.mutate(
        { token, otpCode },
        {
          onSuccess: (result) => {
            if (!result.success) {
              dispatchOtpFailure(result.error);
              return;
            }
            dispatch({ type: "otp-validated" });
          },
          onError: (err) => dispatchOtpFailure((err as Error).message),
        },
      );
    },
    [token, validateOtp, dispatchOtpFailure],
  );

  const handleResend = useCallback(() => {
    if (step.kind !== "otp-entry" || !token) return;
    const email = step.email;
    validateEmail.mutate(
      { token, email },
      {
        onSuccess: (result) => {
          if (!result.success) {
            if (classifyInviteError(result.error) === "expired") {
              dispatch({ type: "token-expired", message: result.error });
              return;
            }
            igrpToast({
              type: "error",
              id: "invite.resend",
              title: t("toasts.resendFailed"),
              description: serverError(result.error),
            });
            return;
          }
          dispatch({ type: "resend-sent" });
          igrpToast({
            type: "success",
            id: "invite.resend",
            title: t("toasts.resendSuccess"),
          });
        },
        onError: (err) => {
          const message = (err as Error).message;
          if (classifyInviteError(message) === "expired") {
            dispatch({ type: "token-expired", message });
            return;
          }
          igrpToast({
            type: "error",
            id: "invite.resend",
            title: t("toasts.resendFailed"),
            description: serverError(message),
          });
        },
      },
    );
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
          igrpToast({
            type: "success",
            id: "invite.accept",
            title: t("toasts.accepted"),
            description: t("toasts.acceptedDescription"),
          });
          window.location.assign("/");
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
              dispatch({ type: "token-expired", message: result.error });
              return;
            }
            if (cls === "invalid") {
              dispatch({ type: "invitation-invalid", message: result.error });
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
            dispatch({ type: "token-expired", message });
            return;
          }
          if (cls === "invalid") {
            dispatch({ type: "invitation-invalid", message });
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
  } else if (loadingLabel) {
    content = (
      <IGRPAuthCardLayout
        {...chrome}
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
      <InviteCardShell step={1}>
        <InviteOtpStep
          email={step.email}
          otpError={step.otpError}
          isSubmitting={validateOtp.isPending}
          isResending={validateEmail.isPending}
          cooldownUntil={step.lastSentAt + RESEND_COOLDOWN_MS}
          onSubmit={handleOtpSubmit}
          onResend={handleResend}
          onChangeEmail={handleChangeEmail}
        />
      </InviteCardShell>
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
    content = <InviteRejectedStep onBackHome={goHome} />;
  }

  return <div ref={rootRef}>{content}</div>;
}
