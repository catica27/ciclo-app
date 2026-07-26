// Lógica de cálculo de ciclo: detección de ciclos a partir de registros diarios,
// promedios, predicciones de próxima menstruación/ovulación/ventana fértil y fase por día.
// No hace diagnóstico médico: son estimaciones estadísticas simples sobre el propio historial.
import { addDays, diffDays, parseISODate } from "./dateUtils.js";

const DEFAULT_LUTEAL_LENGTH = 14; // duración lútea promedio de referencia (relativamente estable entre mujeres)
const MAX_CYCLES_FOR_AVERAGE = 6;

/**
 * Agrupa entradas con sangrado en episodios de periodo (días consecutivos)
 * y arma la lista de ciclos: { startDate, endDate|null, periodLength, cycleLength|null }
 */
export function buildCyclesFromEntries(entries) {
  const bleedingDates = entries
    .filter((e) => e.bleeding?.present)
    .map((e) => e.date)
    .sort();

  if (bleedingDates.length === 0) return [];

  const periods = [];
  let block = [bleedingDates[0]];

  for (let i = 1; i < bleedingDates.length; i++) {
    const prev = block[block.length - 1];
    const curr = bleedingDates[i];
    if (diffDays(prev, curr) <= 1) {
      block.push(curr);
    } else {
      periods.push(block);
      block = [curr];
    }
  }
  periods.push(block);

  const cycles = periods.map((block, idx) => {
    const startDate = block[0];
    const periodLength = diffDays(block[0], block[block.length - 1]) + 1;
    const nextStart = periods[idx + 1]?.[0] ?? null;
    return {
      startDate,
      endDate: nextStart ? addDays(nextStart, -1) : null,
      periodLength,
      cycleLength: nextStart ? diffDays(startDate, nextStart) : null,
    };
  });

  return cycles;
}

function average(numbers) {
  if (!numbers.length) return null;
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

function stdDev(numbers) {
  if (numbers.length < 2) return 0;
  const avg = average(numbers);
  const variance = average(numbers.map((n) => (n - avg) ** 2));
  return Math.sqrt(variance);
}

/**
 * Calcula promedios de duración de ciclo y de sangrado usando los últimos ciclos completos.
 * Si no hay suficiente historial, cae en los valores por defecto del perfil.
 */
export function computeAverages(cycles, profile) {
  const completed = cycles.filter((c) => c.cycleLength != null).slice(-MAX_CYCLES_FOR_AVERAGE);
  const cycleLengths = completed.map((c) => c.cycleLength);
  const periodLengths = cycles.slice(-MAX_CYCLES_FOR_AVERAGE).map((c) => c.periodLength);

  const averageCycleLength = Math.round(average(cycleLengths) ?? profile.averageCycleLength ?? 28);
  const averagePeriodLength = Math.round(average(periodLengths) ?? profile.averagePeriodLength ?? 5);
  const cycleLengthStdDev = stdDev(cycleLengths);

  let regularity = "sin_datos";
  if (cycleLengths.length >= 2) {
    if (cycleLengthStdDev <= 4) regularity = "regular";
    else if (cycleLengthStdDev <= 9) regularity = "algo_irregular";
    else regularity = "irregular";
  }

  return { averageCycleLength, averagePeriodLength, cycleLengthStdDev, regularity, sampleSize: cycleLengths.length };
}

/**
 * Predicciones: próxima menstruación, ovulación estimada y ventana fértil,
 * a partir del último ciclo registrado y los promedios calculados.
 */
export function computePredictions(cycles, averages) {
  if (!cycles.length) return null;
  const last = cycles[cycles.length - 1];
  const { averageCycleLength } = averages;

  const nextPeriodStart = addDays(last.startDate, averageCycleLength);
  const lutealLength = Math.min(DEFAULT_LUTEAL_LENGTH, averageCycleLength - 7);
  const ovulationEstimate = addDays(nextPeriodStart, -lutealLength);
  const fertileWindowStart = addDays(ovulationEstimate, -5);
  const fertileWindowEnd = addDays(ovulationEstimate, 1);

  return {
    lastPeriodStart: last.startDate,
    nextPeriodStart,
    ovulationEstimate,
    fertileWindowStart,
    fertileWindowEnd,
  };
}

/**
 * Determina en qué ciclo (histórico o el actual/proyectado) cae una fecha dada.
 */
function findCycleForDate(date, cycles, averages) {
  for (const cycle of cycles) {
    const end = cycle.endDate ?? addDays(cycle.startDate, averages.averageCycleLength - 1);
    if (date >= cycle.startDate && date <= end) return cycle;
  }
  // Fecha futura más allá del último ciclo conocido: proyectar ciclos siguientes.
  const last = cycles[cycles.length - 1];
  if (!last) return null;
  let cursor = last.startDate;
  let length = last.cycleLength ?? averages.averageCycleLength;
  while (true) {
    const cycleEnd = addDays(cursor, length - 1);
    if (date >= cursor && date <= cycleEnd) {
      return { startDate: cursor, endDate: cycleEnd, periodLength: averages.averagePeriodLength, cycleLength: length, projected: true };
    }
    if (date < cursor) return null;
    cursor = addDays(cursor, length);
    length = averages.averageCycleLength;
  }
}

/**
 * Fase del ciclo para una fecha concreta: "menstrual" | "follicular" | "ovulatory" | "luteal" | null
 * Si hay un registro real de sangrado ese día, manda el dato real sobre la estimación.
 */
export function getPhaseForDate(date, { cycles, averages, entryByDate }) {
  const entry = entryByDate?.[date];
  if (entry?.bleeding?.present) return "menstrual";

  const cycle = findCycleForDate(date, cycles, averages);
  if (!cycle) return null;

  const cycleLength = cycle.cycleLength ?? averages.averageCycleLength;
  const periodLength = cycle.periodLength ?? averages.averagePeriodLength;
  const cycleDay = diffDays(cycle.startDate, date) + 1;
  const ovulationDay = Math.max(cycleLength - DEFAULT_LUTEAL_LENGTH, periodLength + 1);

  if (cycleDay <= periodLength) return "menstrual";
  if (cycleDay < ovulationDay - 2) return "follicular";
  if (cycleDay <= ovulationDay + 1) return "ovulatory";
  return "luteal";
}

export function getCurrentCycleDay(date, cycles) {
  const last = cycles[cycles.length - 1];
  if (!last) return null;
  return diffDays(last.startDate, date) + 1;
}

/** Edad gestacional a partir de fecha de última regla (FUR) o de concepción. */
export function computeGestationalAge(referenceDate, mode, today) {
  const lmp = mode === "conception" ? addDays(referenceDate, -14) : referenceDate;
  const totalDays = diffDays(lmp, today);
  const weeks = Math.floor(totalDays / 7);
  const days = totalDays % 7;
  const trimester = weeks < 13 ? 1 : weeks < 27 ? 2 : 3;
  const estimatedDueDate = addDays(lmp, 280);
  return { weeks: Math.max(weeks, 0), days: Math.max(days, 0), trimester, estimatedDueDate, totalDays };
}

export function fullCycleAnalysis(entries, profile) {
  const cycles = buildCyclesFromEntries(entries);
  const averages = computeAverages(cycles, profile);
  const predictions = computePredictions(cycles, averages);
  const entryByDate = Object.fromEntries(entries.map((e) => [e.date, e]));
  return { cycles, averages, predictions, entryByDate };
}
