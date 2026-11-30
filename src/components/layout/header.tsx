"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/ui/search-bar";
import { Container } from "@/components/layout/container";
import { useAuth } from "@/lib/auth/auth-context";
import { fr } from "@/content/fr";
import { Menu, X, User, LogOut, Search } from "lucide-react";

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { user, profile, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMobileSearchOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[rgba(10,11,10,0.85)] backdrop-blur-[12px] border-b border-[var(--line)]">
        <Container className="flex h-16 md:h-[72px] items-center justify-between gap-[var(--space-4)] min-w-0">
          {/* Logo à gauche */}
          <div className="flex items-center shrink-0">
            <Logo />
          </div>

          {/* Barre de recherche compacte (Desktop, 420px max) */}
          <div className="hidden lg:flex flex-1 max-w-[420px] mx-[var(--space-4)]">
            <SearchBar size="compact" />
          </div>

          {/* Navigation Desktop + Auth */}
          <div className="hidden md:flex items-center gap-[var(--space-6)] shrink-0">
            <nav className="flex items-center gap-[var(--space-6)] text-small font-medium">
              <Link
                href="/classement"
                className={`py-2 transition-colors whitespace-nowrap ${
                  isActive("/classement")
                    ? "text-[var(--white)] underline decoration-[var(--green)] decoration-2 underline-offset-8"
                    : "text-[var(--text-muted-on-dark)] hover:text-[var(--white)]"
                }`}
              >
                {fr.ranking.navLabel}
              </Link>
              <Link
                href="/enseignants/nouveau"
                className={`py-2 transition-colors whitespace-nowrap ${
                  isActive("/enseignants/nouveau")
                    ? "text-[var(--white)] underline decoration-[var(--green)] decoration-2 underline-offset-8"
                    : "text-[var(--text-muted-on-dark)] hover:text-[var(--white)]"
                }`}
              >
                {fr.teachers.newTitle}
              </Link>
            </nav>

            {mounted && user ? (
              <div className="flex items-center gap-[var(--space-2)]">
                <Link href="/compte">
                  <Button variant="secondary" size="sm" className="gap-[var(--space-2)]">
                    <User className="h-4 w-4" />
                    <span className="max-w-[140px] truncate">
                      {profile?.full_name || fr.common.myAccount}
                    </span>
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  aria-label={fr.common.logout}
                  className="px-2"
                >
                  <LogOut className="h-5 w-5" />
                </Button>
              </div>
            ) : (
              mounted && (
                <Link href="/connexion">
                  <Button variant="primary" size="sm">
                    {fr.common.login}
                  </Button>
                </Link>
              )
            )}
          </div>

          {/* Actions Mobile : loupe + menu */}
          <div className="flex md:hidden items-center gap-[var(--space-1)] shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(true)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-on-dark)] rounded-[var(--radius-sm)]"
              aria-label={fr.common.search}
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-on-dark)] rounded-[var(--radius-sm)]"
              aria-expanded={isMobileMenuOpen}
              aria-label={fr.common.menu}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </Container>
      </header>

      {/* Surimpression recherche plein écran mobile */}
      {isMobileSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={fr.common.search}
          className="fixed inset-0 z-50 bg-[var(--black)] p-[var(--space-4)] flex flex-col gap-[var(--space-4)] md:hidden"
        >
          <div className="flex items-center justify-between">
            <span className="font-display font-semibold text-lg text-[var(--white)]">
              {fr.common.search}
            </span>
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(false)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-on-dark)] rounded-[var(--radius-sm)]"
              aria-label={fr.common.close}
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <SearchBar
            size="large"
            autoFocus
            onSearchSubmit={(q) => {
              setIsMobileSearchOpen(false);
              router.push(q ? `/recherche?q=${encodeURIComponent(q)}` : "/recherche");
            }}
          />
        </div>
      )}

      {/* Tiroir menu plein écran mobile */}
      {isMobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={fr.common.menu}
          className="fixed inset-0 z-50 bg-[var(--black)] p-[var(--space-4)] flex flex-col justify-between md:hidden"
        >
          <div className="flex flex-col gap-[var(--space-8)]">
            <div className="flex items-center justify-between h-12">
              <Logo />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-on-dark)] rounded-[var(--radius-sm)]"
                aria-label={fr.common.close}
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <nav className="flex flex-col gap-[var(--space-2)]">
              <Link
                href="/classement"
                className="min-h-[48px] flex items-center text-xl font-display font-semibold text-[var(--text-on-dark)] border-b border-[var(--line)] py-[var(--space-3)]"
              >
                {fr.ranking.navLabel}
              </Link>
              <Link
                href="/recherche"
                className="min-h-[48px] flex items-center text-xl font-display font-semibold text-[var(--text-on-dark)] border-b border-[var(--line)] py-[var(--space-3)]"
              >
                {fr.teachers.searchTitle}
              </Link>
              <Link
                href="/enseignants/nouveau"
                className="min-h-[48px] flex items-center text-xl font-display font-semibold text-[var(--text-on-dark)] border-b border-[var(--line)] py-[var(--space-3)]"
              >
                {fr.teachers.newTitle}
              </Link>
            </nav>
          </div>

          <div className="flex flex-col gap-[var(--space-3)] pb-[var(--space-4)]">
            {mounted && user ? (
              <>
                <Link href="/compte" className="w-full">
                  <Button variant="primary" className="w-full gap-[var(--space-2)]">
                    <User className="h-4 w-4" />
                    <span>{profile?.full_name || fr.common.myAccount}</span>
                  </Button>
                </Link>
                <Button variant="secondary" onClick={handleSignOut} className="w-full">
                  {fr.common.logout}
                </Button>
              </>
            ) : (
              mounted && (
                <>
                  <Link href="/connexion" className="w-full">
                    <Button variant="primary" className="w-full">
                      {fr.common.login}
                    </Button>
                  </Link>
                  <Link href="/inscription" className="w-full">
                    <Button variant="secondary" className="w-full">
                      {fr.common.register}
                    </Button>
                  </Link>
                </>
              )
            )}
          </div>
        </div>
      )}
    </>
  );
}
