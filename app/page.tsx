"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Boxes, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getFirstFieldErrors, useAdminLogin } from "./_api/api.routes";
import loginImage from "./assets/logon.jpg";

export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const login = useAdminLogin({
    onSuccess: () => router.replace("/dashboard"),
    onError: (error) => {
      const errors = getFirstFieldErrors(error);
      setFieldErrors(errors);
      setFormError(Object.keys(errors).length ? "" : error.message);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError("");
    login.mutate({ email, password });
  }

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError("");
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      <section className="relative min-h-[260px] overflow-hidden bg-primary lg:min-h-screen">
        <Image
          src={loginImage}
          alt="Lush green leaves"
          fill
          priority
          sizes="(max-width: 1023px) 100vw, 50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-primary/45 to-primary/75" />
        <div className="relative flex h-full min-h-[260px] flex-col justify-between p-7 text-white sm:p-10 lg:min-h-screen lg:p-14">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
              <Boxes aria-hidden="true" className="size-6" />
            </span>
            <span className="text-lg font-semibold tracking-wide">
              Inventory
            </span>
          </div>
          <div className="max-w-lg pb-2 lg:pb-6">
            <span className="mb-5 block h-1 w-12 rounded-full bg-secondary" />
            <h1 className="max-w-md text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              A clearer view of your inventory.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/80 sm:text-base">
              Sign in to manage your products and keep your operations moving.
            </p>
          </div>
          <p className="hidden text-xs text-white/65 lg:block">
            Inventory management, made simple.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-14">
        <div className="w-full max-w-[420px]">
          <div className="mb-9 lg:hidden">
            <div className="flex items-center gap-2 text-primary">
              <Boxes aria-hidden="true" className="size-5" />
              <span className="font-semibold">Inventory</span>
            </div>
          </div>

          <div className="mb-8">
            <p className="mb-3 text-sm font-medium text-primary">
              Admin workspace
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Welcome back
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Enter your details to sign in to your account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="text-sm font-medium text-foreground"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearFieldError("email");
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className="flex h-12 w-full rounded-lg border border-input bg-white px-3.5 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15"
                placeholder="you@company.com"
              />
              {fieldErrors.email && (
                <p id="email-error" className="text-sm text-destructive">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="password"
                className="text-sm font-medium text-foreground"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearFieldError("password");
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? "password-error" : undefined
                  }
                  className="flex h-12 w-full rounded-lg border border-input bg-white px-3.5 pr-12 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="size-4" />
                  ) : (
                    <Eye aria-hidden="true" className="size-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className="text-sm text-destructive">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
              >
                {formError}
              </p>
            )}

            <Button
              type="submit"
              disabled={login.isPending}
              className="h-12 w-full gap-2 rounded-lg text-sm font-semibold shadow-sm"
            >
              {login.isPending ? "Signing in..." : "Sign in"}
              {!login.isPending && (
                <ArrowRight aria-hidden="true" className="size-4" />
              )}
            </Button>
          </form>

          <p className="mt-8 text-center text-xs leading-5 text-muted-foreground">
            Secure access for authorized administrators.
          </p>
        </div>
      </section>
    </main>
  );
}
