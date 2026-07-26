// Catálogo único de síntomas, usado tanto por el editor de día como por el recomendador.
export const SYMPTOMS = [
  { id: "cramps", label: "Dolor / cólicos", emoji: "😖" },
  { id: "headache", label: "Dolor de cabeza", emoji: "🤕" },
  { id: "moodSwings", label: "Cambios de ánimo", emoji: "🎭" },
  { id: "bloating", label: "Hinchazón", emoji: "🎈" },
  { id: "acne", label: "Acné", emoji: "🔴" },
  { id: "breastTenderness", label: "Sensibilidad en senos", emoji: "💗" },
  { id: "fatigue", label: "Cansancio", emoji: "🥱" },
  { id: "nausea", label: "Náuseas", emoji: "🤢" },
  { id: "hotFlashes", label: "Sofocos", emoji: "🔥" },
  { id: "sleepChanges", label: "Cambios de sueño", emoji: "🌙" },
];

export function getSymptomLabel(id) {
  return SYMPTOMS.find((s) => s.id === id)?.label || id;
}
