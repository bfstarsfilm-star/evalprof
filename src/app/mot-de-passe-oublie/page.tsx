"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import { fr } from "@/content/fr";
import { ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const { success, error: toastError } = useToast();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toastError(fr.auth.emailInvalidError);
      return;
    }

    setIsLoading(true);
    try {
      const res = await resetPassword(email);
      if (res.error) {
        toastError(res.error);
        setIsLoading(false);
        return;
      }
      setIsSent(true);
      success("E-mail de réinitialisation envoyé.");
    } catch (err: any) {
      toastError(err.message || fr.common.error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container>
        <div className="max-w-[560px] mx-auto">
          <Card className="flex flex-col gap-[var(--space-6)]">
            <div className="flex flex-col gap-[var(--space-2)]">
              <h1 className="text-2xl md:text-3xl font-bold font-display text-[var(--text-on-dark)]">
                {fr.auth.forgotPasswordTitle}
              </h1>
              <p className="text-small text-[var(--text-muted-on-dark)]">
                {fr.auth.forgotPasswordSubtitle}
              </p>
            </div>

            {isSent ? (
              <div className="flex flex-col gap-[var(--space-4)] py-[var(--space-4)]">
                <p className="text-small text-[var(--text-on-dark)]">
                  Un e-mail de réinitialisation a été envoyé à l’adresse{" "}
                  <span className="font-semibold">{email}</span> si elle correspond à un compte actif.
                </p>
                <Link href="/connexion">
                  <Button variant="secondary" className="w-full">
                    {fr.auth.submitLogin}
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]">
                <Input
                  type="email"
                  label={fr.auth.emailLabel}
                  placeholder={fr.auth.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <div className="flex justify-end pt-[var(--space-2)]">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isLoading}
                    className="w-full sm:w-auto"
                  >
                    {fr.auth.submitForgotPassword}
                  </Button>
                </div>
              </form>
            )}

            <div className="border-t border-[var(--line)] pt-[var(--space-4)]">
              <Link
                href="/connexion"
                className="inline-flex items-center gap-[var(--space-2)] text-small text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] underline-offset-4"
              >
                <ArrowLeft className="h-4 w-4 text-[var(--green)]" />
                <span>{fr.auth.submitLogin}</span>
              </Link>
            </div>
          </Card>
        </div>
      </Container>
    </div>
  );
}
