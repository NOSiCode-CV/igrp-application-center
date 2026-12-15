import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import { makeOAuthClientSchemas } from "@/features/oauth-clients/oauth-client-schemas";
import {
  emptyIdentityValues,
  machineClientFormValues,
  makeServiceAccountIdentitySchema,
} from "@/features/service-accounts/service-account-schemas";
import pt from "@/i18n/messages/pt.json";

const serviceAccountIdentitySchema = makeServiceAccountIdentitySchema(
  createTranslator({
    locale: "pt",
    messages: pt,
    namespace: "serviceAccounts.validation",
  }),
);

function issues(values: unknown) {
  const r = serviceAccountIdentitySchema.safeParse(values);
  return r.success
    ? []
    : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}

describe("serviceAccountIdentitySchema", () => {
  it("requires a name", () => {
    expect(issues(emptyIdentityValues())).toEqual(["name: Indique o nome."]);
  });
  it("accepts name and description at their column limits", () => {
    expect(
      issues({
        name: "x".repeat(180),
        description: "y".repeat(500),
        active: true,
      }),
    ).toEqual([]);
  });

  it("caps name at 180 and description at 500", () => {
    expect(
      issues({
        ...emptyIdentityValues(),
        name: "x".repeat(181),
        description: "y".repeat(501),
      }),
    ).toEqual([
      "name: Até 180 caracteres.",
      "description: Até 500 caracteres.",
    ]);
  });

  it("accepts a valid identity", () => {
    expect(issues({ name: "Nightly", description: "", active: true })).toEqual(
      [],
    );
  });
});

const { oauthClientFormSchema } = makeOAuthClientSchemas(
  createTranslator({
    locale: "pt",
    messages: pt,
    namespace: "oauthClients.validation",
  }),
);

describe("machineClientFormValues", () => {
  it("is a client_credentials-only client that starts with igrp.api.read (board T16)", () => {
    const v = machineClientFormValues();
    expect(v.grantTypes).toEqual(["client_credentials"]);
    expect(v.scopes).toEqual(["igrp.api.read"]);
  });
  it("validates once clientId and name are filled", () => {
    const r = oauthClientFormSchema.safeParse({
      ...machineClientFormValues(),
      clientId: "nightly-etl",
      clientName: "Nightly ETL",
      scopes: ["api.read"],
    });
    expect(r.success).toBe(true);
  });
});
