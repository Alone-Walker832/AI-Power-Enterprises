"use client";

import { Copy, Download, KeyRound } from "lucide-react";
import { useActionState, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  adminLogin,
  adminVerify,
  confirmEnrollment,
  redeemRecoveryCode,
  regenerateRecoveryCodes,
  startEnrollment,
  type CodesState,
  type EnrollState,
} from "@/app/admin/actions";
import {
  CodeField,
  Field,
  FormAlert,
  PasswordField,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { IDLE } from "@/lib/auth/form-state";

export function AdminLoginForm() {
  const [state, action] = useActionState(adminLogin, IDLE);
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        required
        defaultValue={state.values?.["email"]}
        error={state.errors?.["email"]}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        required
        error={state.errors?.["password"]}
      />
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton>Continue</SubmitButton>
    </form>
  );
}

export function VerifyForm() {
  const [state, action] = useActionState(adminVerify, IDLE);
  return (
    <form action={action} className="space-y-4" noValidate>
      <CodeField error={state.errors?.["code"]} />
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton>Verify</SubmitButton>
    </form>
  );
}

export function RecoveryForm() {
  const [state, action] = useActionState(redeemRecoveryCode, IDLE);
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field
        label="Recovery code"
        name="code"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={40}
        placeholder="XXXX-XXXX-XXXX-XXXX"
        required
        autoFocus
        error={state.errors?.["code"]}
        className="text-center font-mono tracking-widest uppercase"
      />
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton>Reset authenticator</SubmitButton>
    </form>
  );
}

export function EnrollPanel() {
  const [start, startAction] = useActionState<EnrollState>(startEnrollment, IDLE);
  const [confirm, confirmAction] = useActionState<EnrollState, FormData>(confirmEnrollment, IDLE);
  const factor = start.factor;

  if (!factor) {
    return (
      <form action={startAction} className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Install Google Authenticator, Microsoft Authenticator or 1Password on your phone, then
          continue.
        </p>
        <FormAlert status={start.status} message={start.message} />
        <SubmitButton>Set up authenticator</SubmitButton>
      </form>
    );
  }

  return (
    <form action={confirmAction} className="space-y-4" noValidate>
      <input type="hidden" name="factorId" value={factor.id} />
      <p className="text-sm text-muted-foreground">Scan this code with your authenticator app.</p>
      {/* A data: URL from Supabase; next/image cannot optimise it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={factor.qr}
        alt="QR code for your authenticator app"
        width={192}
        height={192}
        className="mx-auto size-48 rounded-2xl bg-white p-3"
      />
      <details className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
        <summary className="cursor-pointer font-medium">Cannot scan? Enter the key by hand</summary>
        <code className="mt-2 block font-mono text-xs break-all select-all">{factor.secret}</code>
      </details>
      <CodeField error={confirm.errors?.["code"]} />
      <FormAlert status={confirm.status} message={confirm.message} />
      <SubmitButton>Verify and finish</SubmitButton>
    </form>
  );
}

export function RecoveryCodesPanel({ remaining }: { remaining: number | null }) {
  const [state, action] = useActionState<CodesState>(regenerateRecoveryCodes, IDLE);
  const [saved, setSaved] = useState(false);
  const text = state.codes?.join("\n") ?? "";

  const confirmReplace = (event: FormEvent) => {
    if (remaining && !window.confirm("Your current recovery codes will stop working. Continue?")) {
      event.preventDefault();
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setSaved(true);
    toast.success("Recovery codes copied");
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([`${text}\n`], { type: "text/plain" }));
    const link = Object.assign(document.createElement("a"), {
      href: url,
      download: "recovery-codes.txt",
    });
    link.click();
    URL.revokeObjectURL(url);
    setSaved(true);
  };

  return (
    <div className="space-y-4">
      {state.codes ? (
        <>
          <p className="text-sm text-muted-foreground">
            Save these somewhere safe, not on this computer alone. They are shown only now, and each
            works once.
          </p>
          <ul className="grid gap-2 rounded-xl border border-border bg-muted/40 p-4 font-mono text-sm sm:grid-cols-2">
            {state.codes.map((code) => (
              <li key={code} className="select-all">
                {code}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={copy}>
              <Copy aria-hidden="true" /> Copy
            </Button>
            <Button type="button" variant="outline" onClick={download}>
              <Download aria-hidden="true" /> Download
            </Button>
          </div>
          {saved && <p className="text-xs text-muted-foreground">Keep the copy private.</p>}
        </>
      ) : (
        <form action={action} onSubmit={confirmReplace} className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {remaining === null
              ? "The number of unused codes could not be read."
              : remaining === 0
                ? "You have no recovery codes. Create them now, or a lost phone will lock you out."
                : `${remaining} unused recovery ${remaining === 1 ? "code" : "codes"}.`}
          </p>
          <FormAlert status={state.status} message={state.message} />
          <SubmitButton variant="outline" className="w-auto">
            <KeyRound aria-hidden="true" /> Create new codes
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
