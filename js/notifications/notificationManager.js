// Recordatorios locales vía Notification API. No hay servidor push: los recordatorios se
// comprueban cuando la app está abierta o en primer plano (al cargar, o cada cierto intervalo).
// Para notificaciones fiables con la app totalmente cerrada haría falta Push API + servidor,
// fuera del alcance de esta primera versión centrada en privacidad "todo en el dispositivo".
import { getAllEntries } from "../storage/cycleRepository.js";
import { fullCycleAnalysis } from "../core/cycleCalculator.js";
import { todayISO, diffDays } from "../core/dateUtils.js";

const CHECK_INTERVAL_MS = 60 * 60 * 1000; // 1 hora
const NOTIFIED_LOG_KEY = "ciclo-notified-log"; // solo guarda qué avisos ya se mostraron hoy, no datos de salud

export async function requestNotificationPermission() {
  if (!("Notification" in window)) return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

function alreadyNotifiedToday(key) {
  const log = JSON.parse(localStorage.getItem(NOTIFIED_LOG_KEY) || "{}");
  return log[key] === todayISO();
}

function markNotified(key) {
  const log = JSON.parse(localStorage.getItem(NOTIFIED_LOG_KEY) || "{}");
  log[key] = todayISO();
  localStorage.setItem(NOTIFIED_LOG_KEY, JSON.stringify(log));
}

async function showNotification(title, body, tag) {
  if (Notification.permission !== "granted") return;
  if (navigator.serviceWorker) {
    const reg = await navigator.serviceWorker.ready.catch(() => null);
    if (reg) {
      reg.showNotification(title, { body, tag, icon: "icons/icon-192.png" });
      return;
    }
  }
  new Notification(title, { body, tag, icon: "icons/icon-192.png" });
}

async function checkReminders(profile) {
  if (!profile.onboardingCompleted || Notification.permission !== "granted") return;

  const today = todayISO();

  if (profile.reminders.medication.enabled && !alreadyNotifiedToday("medication")) {
    markNotified("medication");
    await showNotification("Recordatorio", "Es hora de tu anticonceptivo / medicación de hoy.", "medication");
  }

  if (!profile.reminders.period.enabled && !profile.reminders.fertileWindow.enabled) return;

  const entries = await getAllEntries();
  const { predictions } = fullCycleAnalysis(entries, profile);
  if (!predictions) return;

  if (profile.reminders.period.enabled) {
    const daysUntil = diffDays(today, predictions.nextPeriodStart);
    if (daysUntil === profile.reminders.period.daysBefore && !alreadyNotifiedToday("period")) {
      markNotified("period");
      await showNotification("Tu periodo se acerca", `Se estima que comience en ${daysUntil} día(s).`, "period");
    }
  }

  if (profile.reminders.fertileWindow.enabled) {
    if (today === predictions.fertileWindowStart && !alreadyNotifiedToday("fertile")) {
      markNotified("fertile");
      await showNotification("Ventana fértil", "Hoy comienza tu ventana fértil estimada.", "fertile");
    }
  }
}

export function initNotifications(getProfile) {
  const run = () => {
    const profile = getProfile();
    if (profile) checkReminders(profile);
  };
  run();
  setInterval(run, CHECK_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") run();
  });
}
