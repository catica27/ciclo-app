// Punto único para distinguir funcionalidad free/premium.
// Hoy no hay pagos integrados: isPremium vive en el perfil local y siempre parte en false.
// TODO(monetización): cuando exista backend de suscripciones, reemplazar isPremiumUser()
// por una verificación real (ej. consultar estado de suscripción cacheado tras validar recibo
// de compra in-app / Stripe, con expiración y refresco periódico).

export const PREMIUM_FEATURES = {
  PDF_EXPORT: "pdf_export", // exportar reportes en PDF para el médico
  MULTI_DEVICE_SYNC: "multi_device_sync", // sincronización cifrada multi-dispositivo
  ADVANCED_PREDICTIONS: "advanced_predictions", // predicciones más precisas (modelos con más variables)
  EXTENDED_EDUCATION: "extended_education", // biblioteca educativa extendida
  AD_FREE: "ad_free",
};

export function isPremiumUser(profile) {
  return Boolean(profile?.isPremium);
}

export function hasFeature(profile, featureKey) {
  // Fase 1: todo lo listado en PREMIUM_FEATURES requiere isPremium true.
  // Ampliable a futuro a un mapa granular por feature si se necesitan planes distintos.
  if (!Object.values(PREMIUM_FEATURES).includes(featureKey)) return true; // feature no marcada como premium => free
  return isPremiumUser(profile);
}

// TODO(monetización): agregar aquí lógica de anuncios no intrusivos para el tier free
// (ej. un slot de banner discreto en educationView cuando !isPremiumUser(profile) && AD_FREE no aplica).
