import React from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Home, AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="bg-[var(--black)] py-[var(--space-16)] md:py-[var(--space-24)]">
      <Container>
        <div className="max-w-[560px] mx-auto">
          <Card className="flex flex-col items-center text-center gap-[var(--space-6)] p-[var(--space-8)]">
            <div className="w-16 h-16 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)]">
              <AlertCircle className="h-8 w-8" />
            </div>

            <div className="flex flex-col gap-[var(--space-2)]">
              <span className="text-xs uppercase tracking-wider font-bold text-[var(--green)]">
                Erreur 404
              </span>
              <h1 className="text-2xl md:text-3xl font-display font-bold text-[var(--text-on-dark)]">
                Page introuvable
              </h1>
              <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                La page que vous recherchez n’existe pas, a été déplacée ou son accès est restreint.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-[var(--space-3)] w-full pt-[var(--space-2)]">
              <Link href="/" className="w-full sm:flex-1">
                <Button variant="primary" className="w-full gap-2">
                  <Home className="h-4 w-4" />
                  <span>Accueil</span>
                </Button>
              </Link>
              <Link href="/recherche" className="w-full sm:flex-1">
                <Button variant="secondary" className="w-full gap-2">
                  <Search className="h-4 w-4" />
                  <span>Rechercher</span>
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </Container>
    </div>
  );
}
