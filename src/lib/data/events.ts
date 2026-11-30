export type EventType =
  | "page_vue"
  | "recherche"
  | "fiche_creee"
  | "avis_depose"
  | "document_envoye"
  | "clic_bientot_disponible";

export interface AnalyticsEvent {
  id: string;
  type: EventType;
  details?: Record<string, any>;
  created_at: string;
}

const LOCAL_EVENTS_KEY = "profclass_events";

export function trackEvent(type: EventType, details?: Record<string, any>): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    const events: AnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    events.unshift({
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type,
      details,
      created_at: new Date().toISOString(),
    });
    // Conserver les 200 derniers événements en local
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(events.slice(0, 200)));
  } catch (err) {
    console.warn("Erreur de suivi d’événement:", err);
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
