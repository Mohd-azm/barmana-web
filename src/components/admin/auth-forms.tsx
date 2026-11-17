"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/components/ui/use-hydrated";
import { adminRequest } from "@/lib/cms/client";
export function AuthForm({
  passwordChange = false,
  csrf = "",
}: {
  passwordChange?: boolean;
  csrf?: string;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    hydrated = useHydrated(),
    router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    const value = (id: string) =>
      (form.elements.namedItem(id) as HTMLInputElement).value;
    try {
      if (passwordChange && value("password") !== value("confirm"))
        throw new Error("تکرار رمز جدید یکسان نیست.");
      await adminRequest(
        passwordChange ? "password" : "login",
        csrf,
        "POST",
        passwordChange
          ? { current: value("current"), password: value("password") }
          : { username: value("username"), password: value("password") },
      );
      router.replace("/admin");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="cms-auth cms-panel">
      <span className="eyebrow">مدیریت محتوای بارمانا</span>
      <h1>{passwordChange ? "تغییر رمز عبور" : "ورود مدیر"}</h1>
      <p>
        {passwordChange
          ? "برای امنیت حساب، پیش از ادامه رمز اولیه را تغییر دهید. رمز جدید حداقل ۱۶ نویسه داشته باشد."
          : "ورود فقط برای مدیران مجاز وب‌سایت امکان‌پذیر است."}
      </p>
      <form onSubmit={submit}>
        <fieldset disabled={!hydrated || busy}>
          {!passwordChange && (
            <label htmlFor="username">
              نام کاربری
              <input
                id="username"
                autoComplete="username"
                dir="ltr"
                required
                minLength={3}
                maxLength={50}
              />
            </label>
          )}
          {passwordChange && (
            <label htmlFor="current">
              رمز فعلی
              <input
                id="current"
                type="password"
                autoComplete="current-password"
                dir="ltr"
                required
                maxLength={128}
              />
            </label>
          )}
          <label htmlFor="password">
            {passwordChange ? "رمز جدید" : "رمز عبور"}
            <input
              id="password"
              type="password"
              autoComplete={
                passwordChange ? "new-password" : "current-password"
              }
              dir="ltr"
              required
              minLength={passwordChange ? 16 : 1}
              maxLength={128}
            />
          </label>
          {passwordChange && (
            <label htmlFor="confirm">
              تکرار رمز جدید
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                dir="ltr"
                required
                minLength={16}
                maxLength={128}
              />
            </label>
          )}
          {error && (
            <p className="cms-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" loading={busy}>
            {passwordChange ? "ثبت رمز جدید" : "ورود به پنل"}
          </Button>
        </fieldset>
      </form>
    </section>
  );
}
export function LogoutButton({ csrf }: { csrf: string }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    router = useRouter();
  return (
    <>
      <Button
        variant="outline"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await adminRequest("logout", csrf, "POST");
            router.replace("/admin/login");
            router.refresh();
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        خروج
      </Button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
