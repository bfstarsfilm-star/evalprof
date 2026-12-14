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
import { GraduationCap, School, Eye, EyeOff } from "lucide-react";
import { GoogleButton } from "@/components/ui/google-button";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/compte";
  const initialRole = searchParams.get("role") === "teacher" ? "teacher" : "student";
  const { signUp, signInWithGoogle } = useAuth();
  const { success, error: toastError } = useToast();

  const [role, setRole] = useState<"student" | "teacher">(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [country, setCountry] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!fullName.trim()) {
      errors.fullName = fr.auth.fullNameRequiredError;
    }
    if (!email.trim() || !email.includes("@")) {
      errors.email = fr.auth.emailInvalidError;
    }
    if (password.length < 8) {
      errors.password = fr.auth.passwordMinLengthError;
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const res = await signUp({
        email,
        password,
        fullName,
        role,
        country: country.trim() || undefined,
      });

      if (res.error) {
        toastError(res.error);
        setIsLoading(false);
        return;
      }

      if (res.needsEmailConfirmation) {
        success("Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse avant de te connecter.");
        setIsLoading(false);
        return;
      }

      success(fr.auth.registerSuccess);
      router.replace(nextUrl);
      router.refresh();
    } catch (err: any) {
      toastError(err.message || fr.common.error);
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    try {
      const res = await signInWithGoogle({ role, nextUrl });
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
          {fr.auth.registerTitle}
        </h1>
        <p className="text-small text-[var(--text-muted-on-dark)]">
          {fr.auth.registerSubtitle}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]">
        {/* Choix du rôle (étudiant ou enseignant uniquement - jamais admin) */}
        <div className="flex flex-col gap-[var(--space-2)]">
          <label className="text-small font-medium text-[var(--text-on-dark)]">
            {fr.auth.roleLabel}
          </label>
          <div className="grid grid-cols-2 gap-[var(--space-2)]">
            <button
              type="button"
              onClick={() => setRole("student")}
              className={`flex flex-col items-center justify-center p-[var(--space-3)] rounded-[var(--radius-md)] border text-small font-medium transition-all min-h-[56px] ${
                role === "student"
                  ? "border-[var(--green)] bg-[var(--black-3)] text-[var(--green)] ring-1 ring-[var(--green)]"
                  : "border-[var(--line)] bg-[var(--black-2)] text-[var(--text-muted-on-dark)] hover:bg-[var(--black-3)]"
              }`}
            >
              <GraduationCap className="h-5 w-5 mb-1" />
              <span>{fr.roles.student}</span>
            </button>

            <button
              type="button"
              onClick={() => setRole("teacher")}
              className={`flex flex-col items-center justify-center p-[var(--space-3)] rounded-[var(--radius-md)] border text-small font-medium transition-all min-h-[56px] ${
                role === "teacher"
                  ? "border-[var(--green)] bg-[var(--black-3)] text-[var(--green)] ring-1 ring-[var(--green)]"
                  : "border-[var(--line)] bg-[var(--black-2)] text-[var(--text-muted-on-dark)] hover:bg-[var(--black-3)]"
              }`}
            >
              <School className="h-5 w-5 mb-1" />
              <span>{fr.roles.teacher}</span>
            </button>
          </div>
        </div>

        {/* Inscription avec Google */}
        <div className="flex flex-col gap-[var(--space-3)] pt-[var(--space-1)]">
          <GoogleButton
            onClick={handleGoogleSignUp}
            isLoading={isLoading}
            disabled={isLoading}
            text={`S'inscrire avec Google (${role === "student" ? "Étudiant" : "Enseignant"})`}
          />

          <div className="relative flex items-center justify-center my-1">
            <div className="border-t border-[var(--line)] w-full" />
            <span className="bg-[var(--black-2)] px-3 text-xs text-[var(--text-muted-on-dark)] uppercase tracking-wider">
              ou avec une adresse e-mail
            </span>
          </div>
        </div>

        <Input
          label={fr.auth.fullNameLabel}
          placeholder={fr.auth.fullNamePlaceholder}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={formErrors.fullName}
          required
        />

        <Input
          type="email"
          label={fr.auth.emailLabel}
          placeholder={fr.auth.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={formErrors.email}
          required
        />

        <Input
          type={showPassword ? "text" : "password"}
          label={fr.auth.passwordLabel}
          placeholder={fr.auth.passwordPlaceholder}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={formErrors.password}
          helperText="Au moins 8 caractères."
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

        <Input
          label={fr.auth.countryLabel}
          placeholder={fr.auth.countryPlaceholder}
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isLoading}
          className="w-full mt-[var(--space-2)]"
        >
          {fr.auth.submitRegister}
        </Button>
      </form>

      <div className="text-small text-[var(--text-muted-on-dark)] border-t border-[var(--line)] pt-[var(--space-4)]">
        {fr.auth.haveAccountPrompt}{" "}
        <Link
          href={
            nextUrl && nextUrl !== "/compte"
              ? `/connexion?next=${encodeURIComponent(nextUrl)}`
              : "/connexion"
          }
          className="text-[var(--text-on-dark)] font-semibold hover:underline decoration-[var(--green)] underline-offset-4"
        >
          {fr.auth.submitLogin}
        </Link>
      </div>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container>
        <div className="max-w-[560px] mx-auto">
          <Suspense fallback={<Skeleton className="h-96 w-full" />}>
            <RegisterForm />
          </Suspense>
        </div>
      </Container>
    </div>
  );
}
