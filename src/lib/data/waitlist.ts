export interface WaitlistEntry {
  id: string;
  feature_name: string;
  email: string;
  created_at: string;
}

const LOCAL_WAITLIST_KEY = "profclass_waitlist";

export function saveWaitlistEntry(featureName: string, email: string): { success: boolean; error?: string } {
  if (!email || !email.includes("@")) {
    return { success: false, error: "Veuillez saisir une adresse e-mail valide." };
  }

  if (typeof window === "undefined") {
    return { success: true };
  }

  try {
    const raw = localStorage.getItem(LOCAL_WAITLIST_KEY);
    const list: WaitlistEntry[] = raw ? JSON.parse(raw) : [];
    
    // Éviter les doublons stricts pour la même fonctionnalité
    const alreadyRegistered = list.some(
      (entry) =>
        entry.email.toLowerCase() === email.toLowerCase().trim() &&
        entry.feature_name === featureName
    );

    if (!alreadyRegistered) {
      list.unshift({
        id: `waitlist-${Date.now()}`,
        feature_name: featureName,
        email: email.trim().toLowerCase(),
        created_at: new Date().toISOString(),
      });
      localStorage.setItem(LOCAL_WAITLIST_KEY, JSON.stringify(list));
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Erreur lors de l’enregistrement." };
  }
}

export function getWaitlistEntries(): WaitlistEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_WAITLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
