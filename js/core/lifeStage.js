// Definición de etapas de vida y cómo cada una adapta la interfaz.
export const LIFE_STAGES = [
  {
    id: "menarche",
    label: "Primera menstruación / adolescencia",
    shortLabel: "Menarquia",
    calendarMode: "cycle",
    showPredictions: false, // los ciclos suelen ser irregulares al inicio; evitamos predicciones prematuras
  },
  {
    id: "regular",
    label: "Ciclo regular",
    shortLabel: "Ciclo regular",
    calendarMode: "cycle",
    showPredictions: true,
  },
  {
    id: "tryingToConceive",
    label: "Búsqueda de embarazo / fertilidad",
    shortLabel: "Buscando embarazo",
    calendarMode: "cycle",
    showPredictions: true,
    highlightFertility: true,
  },
  {
    id: "pregnant",
    label: "Embarazo",
    shortLabel: "Embarazo",
    calendarMode: "gestational",
    showPredictions: false,
  },
  {
    id: "postpartum",
    label: "Posparto",
    shortLabel: "Posparto",
    calendarMode: "cycle",
    showPredictions: false, // el retorno del ciclo es muy variable, sobre todo con lactancia
  },
  {
    id: "perimenopause",
    label: "Perimenopausia",
    shortLabel: "Perimenopausia",
    calendarMode: "cycle",
    showPredictions: false, // ciclos irregulares por definición: no se proyecta fecha fija
  },
  {
    id: "menopause",
    label: "Menopausia",
    shortLabel: "Menopausia",
    calendarMode: "symptom_only",
    showPredictions: false,
  },
];

export function getLifeStageConfig(id) {
  return LIFE_STAGES.find((s) => s.id === id) || LIFE_STAGES[1];
}
