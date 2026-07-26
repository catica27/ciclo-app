// Motor de recomendación basado en reglas simples: cruza fase del ciclo (o etapa de vida)
// con los síntomas registrados el día actual y arma una lista curada de plantas y aceites.
let remediesDataCache = null;

async function loadRemediesData() {
  if (remediesDataCache) return remediesDataCache;
  const res = await fetch("data/remedies.json");
  remediesDataCache = await res.json();
  return remediesDataCache;
}

/**
 * @param {string|null} phase - "menstrual"|"follicular"|"ovulatory"|"luteal"|null
 * @param {string} lifeStage - id de etapa de vida
 * @param {string[]} todaySymptoms - síntomas registrados hoy
 */
export async function getRecommendations({ phase, lifeStage, todaySymptoms = [] }) {
  const data = await loadRemediesData();

  // Prioridad: si la etapa de vida tiene contenido propio (perimenopausia, menopausia, posparto,
  // embarazo) se usa ese set; si no, se usa la fase del ciclo (modo estándar/fertilidad).
  const stageSection = data.lifeStages[lifeStage];
  const section = stageSection || (phase ? data.phases[phase] : null);

  if (!section) {
    return { section: null, plants: [], essentialOils: [], disclaimers: data.disclaimers, specialNotice: null };
  }

  const rank = (item) => {
    if (!todaySymptoms.length) return 0;
    const matches = (item.forSymptoms || []).filter((s) => todaySymptoms.includes(s)).length;
    return matches;
  };

  const sortBySymptomMatch = (list) =>
    [...(list || [])].sort((a, b) => rank(b) - rank(a));

  return {
    sectionLabel: section.label,
    explanation: section.explanation,
    plants: sortBySymptomMatch(section.plants).slice(0, 4),
    essentialOils: sortBySymptomMatch(section.essentialOils).slice(0, 3),
    disclaimers: data.disclaimers,
    specialNotice: section.specialNotice || null,
  };
}
