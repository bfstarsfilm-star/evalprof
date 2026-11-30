import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { siteConfig } from "@/config/site";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const adminPathSegment = siteConfig.adminPath;
  const isAdminRoute =
    pathname === `/${adminPathSegment}` || pathname.startsWith(`/${adminPathSegment}/`);

  // Lire les cookies de session (Supabase ou profclass_auth_role)
  const roleCookie = request.cookies.get("profclass_auth_role")?.value;
  const emailCookie = request.cookies.get("profclass_auth_email")?.value;
  const decodedEmail = emailCookie ? decodeURIComponent(emailCookie) : "";

  // 1. Protection stricte de la route d'administration côté serveur
  if (isAdminRoute) {
    const isAuthorizedAdmin =
      roleCookie === "admin" &&
      decodedEmail.toLowerCase() === siteConfig.adminEmail.toLowerCase();

    if (!isAuthorizedAdmin) {
      // Rejet réel côté serveur : retourne un statut 403 Interdit
      return new NextResponse(
        JSON.stringify({
          error: "Accès refusé",
          message: "Cette zone est strictement réservée à l’administrateur.",
        }),
        {
          status: 403,
          headers: {
            "content-type": "application/json; charset=utf-8",
          },
        }
      );
    }
  }

  // 2. Protection de l'espace personnel /compte
  if (pathname === "/compte" || pathname.startsWith("/compte/")) {
    if (!roleCookie) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 3. Protection de /enseignants/nouveau (connecté obligatoire)
  if (pathname === "/enseignants/nouveau") {
    if (!roleCookie) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 4. Protection de /enseignants/:id/revendiquer (enseignant uniquement)
  if (pathname.includes("/revendiquer")) {
    if (!roleCookie) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (roleCookie !== "teacher" && roleCookie !== "admin") {
      // Un étudiant ne peut pas revendiquer
      return new NextResponse(
        JSON.stringify({
          error: "Accès refusé",
          message: "La revendication de fiche est réservée aux enseignants.",
        }),
        {
          status: 403,
          headers: {
            "content-type": "application/json; charset=utf-8",
          },
        }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
