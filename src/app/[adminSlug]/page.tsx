import React from "react";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { fr } from "@/content/fr";
import { ShieldAlert } from "lucide-react";
import { AdminDashboard } from "./admin-dashboard";

interface AdminPageProps {
  params: Promise<{ adminSlug: string }>;
}

export default async function AdminPage({ params }: AdminPageProps) {
  const { adminSlug } = await params;

  // Si le chemin ne correspond pas au secret d'administration, renvoyer 404
  if (adminSlug !== siteConfig.adminPath) {
    notFound();
  }

  // Vérification stricte de l'autorisation administrateur côté serveur
  const cookieStore = await cookies();
  const roleCookie = cookieStore.get("profclass_auth_role")?.value;
  const emailCookie = cookieStore.get("profclass_auth_email")?.value;
  const decodedEmail = emailCookie ? decodeURIComponent(emailCookie) : "";

  const isAuthorizedAdmin =
    roleCookie === "admin" &&
    decodedEmail.toLowerCase() === siteConfig.adminEmail.toLowerCase();

  if (!isAuthorizedAdmin) {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)]">
        <Container>
          <div className="max-w-[560px] mx-auto">
            <Card className="flex flex-col items-center text-center gap-[var(--space-4)] border-[var(--error)]">
              <div className="w-12 h-12 rounded-full bg-[var(--error-bg)] flex items-center justify-center text-[var(--error)]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold font-display text-[var(--error)]">
                  {fr.admin.accessDeniedTitle}
                </h1>
                <p className="text-small text-[var(--text-muted-on-dark)] mt-[var(--space-2)]">
                  {fr.admin.accessDeniedDesc}
                </p>
              </div>
            </Card>
          </div>
        </Container>
      </div>
    );
  }

  return <AdminDashboard adminEmail={decodedEmail} />;
}
