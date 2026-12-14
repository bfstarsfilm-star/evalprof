"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { UserRole, Profile } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { siteConfig } from "@/config/site";
import { fr } from "@/content/fr";

interface UserSession {
  id: string;
  email: string;
}

interface AuthContextType {
  user: UserSession | null;
  profile: Profile | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithGoogle: (options?: {
    role?: "student" | "teacher";
    nextUrl?: string;
  }) => Promise<{ error?: string }>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    role: "student" | "teacher";
    country?: string;
  }) => Promise<{ error?: string; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "profclass_auth_session";
const COOKIE_AUTH_ROLE = "profclass_auth_role";
const COOKIE_AUTH_EMAIL = "profclass_auth_email";

function setAuthCookies(role: string, email: string) {
  document.cookie = `${COOKIE_AUTH_ROLE}=${role}; path=/; max-age=604800; SameSite=Lax`;
  document.cookie = `${COOKIE_AUTH_EMAIL}=${encodeURIComponent(email)}; path=/; max-age=604800; SameSite=Lax`;
}

function clearAuthCookies() {
  document.cookie = `${COOKIE_AUTH_ROLE}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${COOKIE_AUTH_EMAIL}=; path=/; max-age=0; SameSite=Lax`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const supabase = createClient();

  const loadProfile = async (
    userId: string,
    userEmail: string,
    fallbackMeta?: { role?: string; full_name?: string; country?: string | null }
  ) => {
    if (supabase) {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (data && !error) {
        const loadedProfile: Profile = {
          ...data,
          email: userEmail,
        };
        setProfile(loadedProfile);
        setAuthCookies(loadedProfile.role, userEmail);
        return loadedProfile;
      }

      // Repli si la ligne profiles n'est pas encore lisible ou créée
      const fallbackRole: UserRole =
        fallbackMeta?.role === "teacher" ? "teacher" : "student";
      const fallbackProfile: Profile = {
        id: userId,
        role: fallbackRole,
        full_name: fallbackMeta?.full_name || userEmail.split("@")[0] || "Étudiant",
        country: fallbackMeta?.country ?? null,
        created_at: new Date().toISOString(),
        email: userEmail,
      };
      setProfile(fallbackProfile);
      setAuthCookies(fallbackRole, userEmail);
      return fallbackProfile;
    }
    return null;
  };

  const refreshProfile = async () => {
    if (!user) return;
    await loadProfile(user.id, user.email);
  };

  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      try {
        if (supabase) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user && isMounted) {
            const currentSession: UserSession = {
              id: session.user.id,
              email: session.user.email || "",
            };
            setUser(currentSession);
            await loadProfile(currentSession.id, currentSession.email);
          }

          const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
              if (session?.user && isMounted) {
                const updatedSession: UserSession = {
                  id: session.user.id,
                  email: session.user.email || "",
                };
                setUser(updatedSession);
                await loadProfile(updatedSession.id, updatedSession.email);
              } else if (isMounted) {
                setUser(null);
                setProfile(null);
                clearAuthCookies();
              }
            }
          );

          return () => {
            subscription.unsubscribe();
          };
        } else {
          // Mode local / démonstration si Supabase n'est pas encore lié
          const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (raw && isMounted) {
            const parsed = JSON.parse(raw);
            setUser(parsed.user);
            setProfile(parsed.profile);
            setAuthCookies(parsed.profile.role, parsed.user.email);
          }
        }
      } catch (err) {
        console.error("Auth init error:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (password.length < 8) {
      return { error: fr.auth.passwordMinLengthError };
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error: error.message };
      }

      if (data.user) {
        const currentSession: UserSession = {
          id: data.user.id,
          email: data.user.email || "",
        };
        setUser(currentSession);
        const p = await loadProfile(
          currentSession.id,
          currentSession.email,
          data.user.user_metadata as any
        );
        if (p) {
          setAuthCookies(p.role, currentSession.email);
        }
      }
      return {};
    }

    return { error: "Service d'authentification non initialisé. Veuillez vérifier la connexion Supabase." };
  };

  const signUp = async ({
    email,
    password,
    fullName,
    role,
    country,
  }: {
    email: string;
    password: string;
    fullName: string;
    role: "student" | "teacher";
    country?: string;
  }) => {
    // S2 & S6 : Impossible de choisir administrateur à l'inscription
    if ((role as string) === "admin") {
      return { error: fr.auth.unauthorizedRole };
    }
    if (role !== "student" && role !== "teacher") {
      return { error: fr.auth.roleRequiredError };
    }
    if (password.length < 8) {
      return { error: fr.auth.passwordMinLengthError };
    }
    if (!fullName.trim()) {
      return { error: fr.auth.fullNameRequiredError };
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role,
            country: country?.trim() || null,
          },
        },
      });

      if (error) {
        return { error: error.message };
      }

      if (data.user) {
        const hasSession = Boolean(data.session);
        if (!hasSession) {
          return { needsEmailConfirmation: true };
        }

        const currentSession: UserSession = {
          id: data.user.id,
          email: data.user.email || "",
        };
        setUser(currentSession);

        // Assurer la création de la ligne profiles
        const { error: profileError } = await supabase.from("profiles").upsert({
          id: data.user.id,
          role,
          full_name: fullName.trim(),
          country: country?.trim() || null,
        });

        if (profileError) {
          console.error("Profile creation error:", profileError);
        }

        const newProfile: Profile = {
          id: data.user.id,
          role,
          full_name: fullName.trim(),
          country: country?.trim() || null,
          created_at: new Date().toISOString(),
          email: currentSession.email,
        };
        setProfile(newProfile);
        setAuthCookies(role, currentSession.email);
      }
      return {};
    }

    return { error: "Service d'authentification non initialisé. Veuillez vérifier la connexion Supabase." };
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    clearAuthCookies();
    setUser(null);
    setProfile(null);
  };

  const signInWithGoogle = async (options?: {
    role?: "student" | "teacher";
    nextUrl?: string;
  }) => {
    if (supabase) {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const targetNext = options?.nextUrl || "/compte";
      const roleQuery = options?.role ? `&role=${options.role}` : "";
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(targetNext)}${roleQuery}`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        return { error: error.message };
      }
      return {};
    }

    return { error: "Service d'authentification non initialisé. Veuillez vérifier la connexion Supabase." };
  };

  const resetPassword = async (email: string) => {
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/compte`,
      });
      if (error) {
        return { error: error.message };
      }
      return {};
    }
    return {};
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        signIn,
        signInWithGoogle,
        signUp,
        signOut,
        resetPassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé dans un AuthProvider");
  }
  return context;
}
