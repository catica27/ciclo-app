// Punto de entrada: registro de service worker, enrutado por hash y estado compartido mínimo.
import { getProfile } from "./storage/settingsRepository.js";
import * as onboarding from "./ui/onboarding.js";
import * as calendarView from "./ui/calendarView.js";
import * as timelineView from "./ui/timelineView.js";
import * as remedyView from "./ui/remedyView.js";
import * as educationView from "./ui/educationView.js";
import * as settingsView from "./ui/settingsView.js";
import { initNotifications } from "./notifications/notificationManager.js";

const viewRoot = document.getElementById("view-root");
const navButtons = Array.from(document.querySelectorAll(".bottom-nav__item"));
const btnSettingsHeader = document.getElementById("btn-settings");

const routes = {
  calendar: calendarView,
  timeline: timelineView,
  remedies: remedyView,
  education: educationView,
  settings: settingsView,
};

let currentProfile = null;

export function getCurrentProfile() {
  return currentProfile;
}

export async function refreshProfile() {
  currentProfile = await getProfile();
  return currentProfile;
}

export function showToast(message, { duration = 3200 } = {}) {
  const region = document.getElementById("toast-region");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  region.appendChild(toast);
  setTimeout(() => toast.remove(), duration);
}

export function navigate(route) {
  window.location.hash = `#${route}`;
}

function currentRouteName() {
  const hash = window.location.hash.replace("#", "");
  return routes[hash] ? hash : "calendar";
}

async function renderRoute() {
  if (!currentProfile.onboardingCompleted) {
    viewRoot.innerHTML = "";
    onboarding.render(viewRoot, {
      profile: currentProfile,
      onComplete: async () => {
        await refreshProfile();
        renderRoute();
      },
    });
    navButtons.forEach((b) => b.hidden = true);
    return;
  }
  navButtons.forEach((b) => b.hidden = false);

  const routeName = currentRouteName();
  navButtons.forEach((btn) => {
    btn.setAttribute("aria-current", btn.dataset.route === routeName ? "page" : "false");
  });

  viewRoot.innerHTML = "";
  viewRoot.focus();
  const view = routes[routeName];
  await view.render(viewRoot, {
    profile: currentProfile,
    refreshProfile,
    navigate,
    showToast,
  });
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").catch((err) => {
        console.error("No se pudo registrar el service worker:", err);
      });
    });
  }
}

async function init() {
  registerServiceWorker();
  await refreshProfile();
  initNotifications(() => currentProfile);

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.dataset.route));
  });
  btnSettingsHeader.addEventListener("click", () => navigate("settings"));
  window.addEventListener("hashchange", renderRoute);

  await renderRoute();
}

init();
