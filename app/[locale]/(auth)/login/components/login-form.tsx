"use client";
import { reportFieldError } from "@/components/ui/use-field-validation";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { Eye, EyeOff, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/types";
import { loginSchema } from "@/services/schema/login.schema";
import { SessionError, useLogin } from "../hooks/use-login";
import { messages } from "../messages";

const field = "mt-1 h-auto w-full rounded-lg border border-foreground/20 bg-background/40 px-3 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/40";
const alternative = "flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-foreground/15 bg-background/30 text-sm font-medium transition hover:bg-background/50 focus-visible:outline-primary";

const subscribe = () => () => {};

export function LoginForm({ locale, googleUrl, initialError = "" }: { locale: Locale; googleUrl?: string; initialError?: string }) {
  // The mock login handler only runs in the browser, after hydration.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const t = messages[locale];
  const login = useLogin();
  const locked = useRef(false);
  const identifier = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(false);
  const [emailOnly, setEmailOnly] = useState(false);
  const [error, setError] = useState(initialError);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) {
      for (const issue of parsed.error.issues.slice().reverse()) {
        const name = String(issue.path[0]);
        reportFieldError(event.currentTarget, name, name === "identifier" ? t.required : t.short);
      }
      return;
    }
    if (emailOnly && identifier.current?.validity.typeMismatch) {
      reportFieldError(event.currentTarget, "identifier", t.invalidEmail);
      identifier.current.focus();
      return;
    }
    locked.current = true;
    setError("");
    try {
      await login.mutateAsync({ credentials: parsed.data, remember: form.has("remember") });
      // Home also serves the public landing page; request it with the new cookie.
      window.location.replace(`/${locale}/home`);
    } catch (error) {
      locked.current = false;
      setError(error instanceof SessionError ? t.sessionError : t.invalid);
    }
  }

  return (
    <form method="post" action={`/${locale}/login`} noValidate onSubmit={submit} className="grid gap-4 text-sm">
      <label className="font-medium">{emailOnly ? t.emailLabel : t.identifier}
        <Input ref={identifier} required name="identifier" type={emailOnly ? "email" : "text"} autoComplete="username" autoCapitalize="none" spellCheck={false} className={field} />
      </label>
      <div data-slot="form-item">
        <label htmlFor="password" className="font-medium">{t.password}</label>
        <div className="relative">
          <Input required minLength={6} id="password" name="password" autoComplete="current-password" type={visible ? "text" : "password"} className={field + " pr-12"} />
          <Button variant="custom" type="button" className="absolute inset-y-0 right-0 px-3" aria-label={visible ? t.hide : t.show} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2"><Checkbox name="remember" />{t.remember}</label>
        <Link href={`/${locale}/forgot-password`} className="text-primary-text hover:underline">{t.forgot}</Link>
      </div>
      {error && <p role="alert" className="font-medium text-destructive">{error}</p>}
      <Button type="submit" variant="gradient" className="h-11 w-full" disabled={!ready || login.isPending || login.isSuccess}>
        {login.isPending ? t.pending : t.login}
      </Button>
      <div className="flex items-center gap-3 text-xs before:h-px before:flex-1 before:bg-foreground/20 after:h-px after:flex-1 after:bg-foreground/20">{t.or}</div>
      <Button variant="custom" type="button" className={alternative} disabled={login.isPending} onClick={event => {
        if (!googleUrl) return setError(t.googleUnavailable);
        const url = new URL(googleUrl, window.location.origin);
        if (url.origin === window.location.origin && event.currentTarget.form && new FormData(event.currentTarget.form).has("remember")) {
          url.searchParams.set("remember", "1");
        }
        window.location.assign(url.href);
      }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
          <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"/>
          <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20.4 20.4 0 0 0 24 44z"/>
          <path fill="#FBBC05" d="M12.6 27.5a12 12 0 0 1 0-7.1v-5.2H5.8a20 20 0 0 0 0 17.5z"/>
          <path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3l5.9-5.9C34.1 5.9 29.5 4 24 4A20.4 20.4 0 0 0 5.8 15.2l6.8 5.2C14.2 15.6 18.7 12.1 24 12.1z"/>
        </svg>{t.google}
      </Button>
      <Button variant="custom" type="button" className={alternative} onClick={() => {
        setEmailOnly(!emailOnly);
        setError("");
        identifier.current?.focus();
      }}><Mail size={18} />{emailOnly ? t.username : t.email}</Button>
    </form>
  );
}
