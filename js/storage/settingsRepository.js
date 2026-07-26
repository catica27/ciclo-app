// Acceso al perfil/configuración de la usuaria (registro único "profile").
import { dbGet, dbPut, STORES } from "./db.js";

const PROFILE_ID = "profile";

export function defaultProfile() {
  return {
    id: PROFILE_ID,
    lifeStage: null, // se define en onboarding: menarche|regular|tryingToConceive|pregnant|postpartum|perimenopause|menopause
    pregnancy: null, // { lmpDate, conceptionDate }
    postpartum: null, // { deliveryDate, breastfeeding }
    averageCycleLength: 28,
    averagePeriodLength: 5,
    reminders: {
      period: { enabled: true, daysBefore: 2 },
      fertileWindow: { enabled: false },
      medication: { enabled: false, time: "09:00", frequency: "daily" },
    },
    // Flag de monetización: distingue features free/premium sin tocar el resto del código.
    // TODO(monetización): reemplazar por verificación real de suscripción cuando exista backend/pagos.
    isPremium: false,
    onboardingCompleted: false,
    createdAt: new Date().toISOString(),
  };
}

export async function getProfile() {
  const profile = await dbGet(STORES.SETTINGS, PROFILE_ID);
  return profile || defaultProfile();
}

export async function saveProfile(profile) {
  profile.id = PROFILE_ID;
  await dbPut(STORES.SETTINGS, profile);
  return profile;
}

export async function updateProfile(partial) {
  const current = await getProfile();
  const updated = { ...current, ...partial };
  return saveProfile(updated);
}
