"use client";

import React, { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveWaitlistEntry } from "@/lib/data/waitlist";
import { trackEvent } from "@/lib/data/events";
import { Sparkles, CheckCircle2 } from "lucide-react";

interface ComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName: string;
  featureTitle: string;
  featureDescription?: string;
}

export function ComingSoonModal({
  isOpen,
  onClose,
  featureName,
  featureTitle,
  featureDescription,
}: ComingSoonModalProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !email.includes("@")) {
      setError("Veuillez saisir une adresse e-mail valide.");
      return;
    }

    setIsSubmitting(true);
    const res = saveWaitlistEntry(featureName, email);
    setIsSubmitting(false);

    if (res.success) {
      trackEvent("clic_bientot_disponible", { feature: featureName, email });
      setSubmitted(true);
    } else {
      setError(res.error || "Une erreur est survenue.");
    }
  };

  const handleClose = () => {
    setEmail("");
    setSubmitted(false);
    setError(null);
    onClose();
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={handleClose}
      title={
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[var(--black-3)] border border-[var(--line)] text-[var(--green)] flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-[var(--green)] block">
              Bientôt disponible
            </span>
            <span>{featureTitle}</span>
          </div>
        </div>
      }
    >
      {submitted ? (
        <div className="flex flex-col items-center text-center gap-[var(--space-3)] py-[var(--space-4)]">
          <CheckCircle2 className="h-10 w-10 text-[var(--green)]" />
          <p className="font-semibold text-[var(--text-on-dark)]">
            Merci pour ton intérêt !
          </p>
          <p className="text-small text-[var(--text-muted-on-dark)]">
            Nous t’avertirons par e-mail dès que cette fonctionnalité sera mise en service.
          </p>
          <Button variant="primary" onClick={handleClose} className="mt-[var(--space-2)]">
            Fermer
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]">
          <p className="text-small text-[var(--text-muted-on-dark)]">
            {featureDescription ||
              "Cette fonctionnalité est actuellement en cours de finalisation. Laisse ton adresse e-mail pour être informé(e) en priorité dès sa sortie."}
          </p>

          <Input
            label="Ton adresse e-mail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ton.adresse@exemple.com"
            error={error || undefined}
            required
          />

          <div className="flex items-center justify-end gap-[var(--space-2)] pt-[var(--space-2)]">
            <Button type="button" variant="ghost" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Me prévenir
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
