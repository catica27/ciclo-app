// CRUD de registros diarios y acceso a ciclos calculados/cacheados.
import { dbGet, dbGetAll, dbPut, dbDelete, STORES } from "./db.js";

/**
 * @typedef {Object} DailyEntry
 * @property {string} date - "YYYY-MM-DD"
 * @property {{present: boolean, intensity: ("spotting"|"light"|"moderate"|"heavy"|null)}} bleeding
 * @property {string[]} symptoms
 * @property {string|null} cervicalMucus
 * @property {number|null} basalTemperature
 * @property {("positive"|"negative"|null)} ovulationTest
 * @property {string} notes
 * @property {string} createdAt
 * @property {string} updatedAt
 */

export function emptyEntry(date) {
  return {
    date,
    bleeding: { present: false, intensity: null },
    symptoms: [],
    cervicalMucus: null,
    basalTemperature: null,
    ovulationTest: null,
    notes: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function getEntry(date) {
  return dbGet(STORES.ENTRIES, date);
}

export async function getAllEntries() {
  const entries = await dbGetAll(STORES.ENTRIES);
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

export async function saveEntry(entry) {
  entry.updatedAt = new Date().toISOString();
  if (!entry.createdAt) entry.createdAt = entry.updatedAt;
  await dbPut(STORES.ENTRIES, entry);
  return entry;
}

export async function deleteEntry(date) {
  return dbDelete(STORES.ENTRIES, date);
}

export async function getCachedCycles() {
  const cycles = await dbGetAll(STORES.CYCLES);
  return cycles.sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export async function replaceCachedCycles(cycles) {
  const existing = await dbGetAll(STORES.CYCLES);
  await Promise.all(existing.map((c) => dbDelete(STORES.CYCLES, c.id)));
  await Promise.all(cycles.map((c) => dbPut(STORES.CYCLES, c)));
}
