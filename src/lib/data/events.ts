import { createClient } from "@/lib/supabase/client";

export type EventType =
  | "page_vue"
  | "recherche"
  | "fiche_creee"
  | "avis_depose"
  | "document_envoye"
  | "clic_bientot_disponible"
  | "fiche_vue"
  | "avis_clic"
  | "avis_etape_note"
  | "avis_etape_cours"
  | "avis_etape_commentaire"
  | "avis_compte_cree"
  | "avis_publie"
  | "avis_abandon"
  | "apres_avis_preuve_clic"
  | "apres_avis_autre_prof_clic"
  | "apres_avis_whatsapp_clic";

export interface AnalyticsEvent {
  id: string;
  type: EventType;
  visitor_id?: string;
  details?: Record<string, any>;
  created_at: string;
}

const LOCAL_EVENTS_KEY = "profclass_events";
const VISITOR_ID_KEY = "evalprof:visitor_id";
const CONSENT_KEYS = ["evalprof_cookie_consent", "profclass_cookie_consent"];

export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    for (const key of CONSENT_KEYS) {
      const val = localStorage.getItem(key);
      if (val === "refused" || val === "denied" || val === "false") {
        return false;
      }
    }
    return true;
  } catch {
    return true;
  }
}

export function getVisitorId(): string {
  if (typeof window === "undefined") return "srv";
  try {
    let vid = localStorage.getItem(VISITOR_ID_KEY);
    if (!vid) {
      vid = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(VISITOR_ID_KEY, vid);
    }
    return vid;
  } catch {
    return "anon";
  }
}

export function trackEvent(type: EventType, details?: Record<string, any>): void {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;

  const visitorId = getVisitorId();
  const payload = { ...details, visitor_id: visitorId };

  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    const events: AnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    events.unshift({
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type,
      visitor_id: visitorId,
      details: payload,
      created_at: new Date().toISOString(),
    });
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(events.slice(0, 500)));
  } catch (err) {
    console.warn("Erreur de suivi d'événement:", err);
  }

  // Enregistrement asynchrone vers la table events si Supabase est configuré
  try {
    const supabase = createClient();
    if (supabase) {
      void supabase
        .from("events")
        .insert({
          visitor_id: visitorId,
          event_name: type,
          properties: payload,
          page_url: window.location.pathname + window.location.search,
        })
        .then(() => {}, () => {});
    }
  } catch {
    // Silencieux si la table ou RLS bloque côté client anonyme
  }
}

export function getEvents(): AnalyticsEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export interface ReviewFunnelMetrics {
  periodDays: number;
  clicks: number;
  published: number;
  publishRate: number;
  abandonsByStep: {
    note: number;
    cours: number;
    commentaire: number;
    compte: number;
  };
}

export function getReviewFunnelMetrics(
  eventsList?: AnalyticsEvent[],
  days = 7
): ReviewFunnelMetrics {
  const events = eventsList ?? getEvents();
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const recent = events.filter((e) => {
    const ts = new Date(e.created_at).getTime();
    return !Number.isNaN(ts) && ts >= cutoff;
  });

  const clicks = recent.filter((e) => e.type === "avis_clic").length;
  const published = recent.filter((e) => e.type === "avis_publie").length;
  const publishRate = clicks > 0 ? Math.round((published / clicks) * 100) : 0;

  const abandons = recent.filter((e) => e.type === "avis_abandon");
  const abandonsByStep = {
    note: abandons.filter((e) => e.details?.step === "note").length,
    cours: abandons.filter((e) => e.details?.step === "cours").length,
    commentaire: abandons.filter((e) => e.details?.step === "commentaire").length,
    compte: abandons.filter((e) => e.details?.step === "compte").length,
  };

  return {
    periodDays: days,
    clicks,
    published,
    publishRate,
    abandonsByStep,
  };
}
