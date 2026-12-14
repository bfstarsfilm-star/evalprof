"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import { fr } from "@/content/fr";
import { Eye, EyeOff } from "lucide-react";
import { GoogleButton } from "@/components/ui/google-button";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/compte";
  const { signIn, signInWithGoogle } = useAuth();
  const { success, error: toastError } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!email.trim() || !email.includes("@")) {
      errors.email = fr.auth.emailInvalidError;
    }
    if (password.length < 8) {
      errors.password = fr.auth.passwordMinLengthError;
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginWithCredentials = async (loginEmail: string, loginPass: string) => {
    setIsLoading(true);
    try {
      const res = await signIn(loginEmail, loginPass);
      if (res.error) {
        toastError(res.error);
        setIsLoading(false);
        return;
      }
      success(fr.auth.loginSuccess);
      router.replace(nextUrl);
      router.refresh();
    } catch (err: any) {
      toastError(err.message || fr.common.error);
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await handleLoginWithCredentials(email, password);
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const res = await signInWithGoogle({ nextUrl });
      if (res.error) {
        toastError(res.error);
        setIsLoading(false);
        return;
      }
      // signInWithGoogle redirige le navigateur vers Google
    } catch (err: any) {
      toastError(err.message || fr.common.error);
      setIsLoading(false);
    }
  };

  return (
    <Card className="flex flex-col gap-[var(--space-6)]">
      <div className="flex flex-col gap-[var(--space-2)]">
        <h1 className="text-2xl md:text-3xl font-bold font-display text-[var(--text-on-dark)]">
          {fr.auth.loginTitle}
        </h1>
        <p className="text-small text-[var(--text-muted-on-dark)]">
          {fr.auth.loginSubtitle}
        </p>
      </div>

      {/* Connexion rapide avec Google */}
      <div className="flex flex-col gap-[var(--space-3)]">
        <GoogleButton
          onClick={handleGoogleLogin}
          isLoading={isLoading}
          disabled={isLoading}
          text="Continuer avec Google"
        />

        <div className="relative flex items-center justify-center my-1">
          <div className="border-t border-[var(--line)] w-full" />
          <span className="bg-[var(--black-2)] px-3 text-xs text-[var(--text-muted-on-dark)] uppercase tracking-wider">
            ou par e-mail
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]">
        <Input
          type="email"
          label={fr.auth.emailLabel}
          placeholder={fr.auth.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={formErrors.email}
          required
        />

        <div>
          <Input
            type={showPassword ? "text" : "password"}
            label={fr.auth.passwordLabel}
            placeholder={fr.auth.passwordPlaceholder}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={formErrors.password}
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                className="p-1.5 text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] transition-colors cursor-pointer rounded-[var(--radius-sm)]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            required
          />
          <div className="flex justify-end mt-[var(--space-2)]">
            <Link
              href="/mot-de-passe-oublie"
              className="text-small text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] underline-offset-4"
            >
              {fr.auth.forgotPasswordLink}
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          isLoading={isLoading}
          className="w-full mt-[var(--space-2)]"
        >
          {fr.auth.submitLogin}
        </Button>
      </form>

      <div className="text-small text-[var(--text-muted-on-dark)] border-t border-[var(--line)] pt-[var(--space-4)]">
        {fr.auth.noAccountPrompt}{" "}
        <Link
          href={
            nextUrl && nextUrl !== "/compte"
              ? `/inscription?next=${encodeURIComponent(nextUrl)}`
              : "/inscription"
          }
          className="text-[var(--text-on-dark)] font-semibold hover:underline decoration-[var(--green)] underline-offset-4"
        >
          {fr.auth.submitRegister}
        </Link>
      </div>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container>
        <div className="max-w-[560px] mx-auto">
          <Suspense fallback={<Skeleton className="h-96 w-full" />}>
            <LoginForm />
          </Suspense>
        </div>
      </Container>
    </div>
  );
}
