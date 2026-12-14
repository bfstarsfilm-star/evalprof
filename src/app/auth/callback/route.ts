import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/compte";

  if (code) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseAnonKey) {
      const cookieStore = await cookies();
      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options: any }>) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // Ignore in route handlers
            }
          },
        },
      });

      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data?.user) {
        const roleParam = searchParams.get("role");
        let resolvedRole =
          roleParam === "teacher" || roleParam === "student" ? roleParam : "student";

        if (roleParam === "teacher" || roleParam === "student") {
          await supabase
            .from("profiles")
            .update({ role: roleParam })
            .eq("id", data.user.id);
        } else {
          const { data: profileRow } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single();
          if (profileRow?.role) {
            resolvedRole = profileRow.role;
          }
        }

        const response = NextResponse.redirect(`${origin}${next}`);
        response.cookies.set("profclass_auth_role", resolvedRole, {
          path: "/",
          maxAge: 604800,
          sameSite: "lax",
        });
        response.cookies.set(
          "profclass_auth_email",
          encodeURIComponent(data.user.email || ""),
          {
            path: "/",
            maxAge: 604800,
            sameSite: "lax",
          }
        );
        return response;
      }
    }
  }

  // Si pas de Supabase configuré ou échec, redirection vers la cible ou connexion
  return NextResponse.redirect(`${origin}${next}`);
}
