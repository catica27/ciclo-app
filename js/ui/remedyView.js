// Vista de remedios naturales: cruza fase actual (o etapa de vida) + síntomas del día.
import { getAllEntries, getEntry } from "../storage/cycleRepository.js";
import { fullCycleAnalysis, getPhaseForDate } from "../core/cycleCalculator.js";
import { getLifeStageConfig } from "../core/lifeStage.js";
import { getRecommendations } from "../recommender/remedyEngine.js";
import { getSymptomLabel } from "../core/symptoms.js";
import { todayISO } from "../core/dateUtils.js";

const PHASES = [
  { id: "menstrual", label: "Menstrual" },
  { id: "follicular", label: "Folicular" },
  { id: "ovulatory", label: "Ovulatoria" },
  { id: "luteal", label: "Lútea" },
];

export async function render(container, ctx) {
  const { profile } = ctx;
  const stageConfig = getLifeStageConfig(profile.lifeStage);
  const hasOwnStageContent = ["perimenopause", "menopause", "postpartum", "pregnant"].includes(profile.lifeStage);

  const today = todayISO();
  const todayEntry = await getEntry(today);
  const todaySymptoms = todayEntry?.symptoms || [];

  let currentPhase = null;
  if (!hasOwnStageContent) {
    const entries = await getAllEntries();
    const analysis = fullCycleAnalysis(entries, profile);
    currentPhase = getPhaseForDate(today, analysis) || "menstrual";
  }

  container.innerHTML = `
    <section class="card">
      <h2>Remedios naturales</h2>
      <p class="text-muted">Sugerencias según ${hasOwnStageContent ? "tu etapa actual" : "tu fase del ciclo"} y los síntomas que registraste hoy.</p>
      ${
        !hasOwnStageContent
          ? `<div class="chip-group" role="group" aria-label="Elegir fase" id="phase-tabs">
              ${PHASES.map(
                (p) => `<button type="button" class="chip" data-phase="${p.id}" aria-pressed="${p.id === currentPhase}">${p.label}</button>`
              ).join("")}
            </div>`
          : ""
      }
    </section>
    <div id="remedy-content"></div>
  `;

  const contentEl = container.querySelector("#remedy-content");
  await renderRecommendations(contentEl, {
    phase: hasOwnStageContent ? null : currentPhase,
    lifeStage: profile.lifeStage,
    todaySymptoms,
  });

  container.querySelector("#phase-tabs")?.addEventListener("click", async (e) => {
    const chip = e.target.closest("[data-phase]");
    if (!chip) return;
    container.querySelectorAll("[data-phase]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    await renderRecommendations(contentEl, { phase: chip.dataset.phase, lifeStage: "regular", todaySymptoms });
  });
}

async function renderRecommendations(el, { phase, lifeStage, todaySymptoms }) {
  const rec = await getRecommendations({ phase, lifeStage, todaySymptoms });

  if (!rec.section && !rec.sectionLabel) {
    el.innerHTML = `<p class="empty-state">Aún no hay contenido para esta selección.</p>`;
    return;
  }

  el.innerHTML = `
    <section class="card">
      <h3>${rec.sectionLabel}</h3>
      <p>${rec.explanation}</p>
      ${
        todaySymptoms.length
          ? `<p class="text-small text-muted">Priorizado según lo que registraste hoy: ${todaySymptoms.map(getSymptomLabel).join(", ")}.</p>`
          : ""
      }
      ${rec.specialNotice ? `<div class="disclaimer"><strong>Importante</strong>${rec.specialNotice}</div>` : ""}
    </section>

    ${
      rec.plants.length
        ? `<section class="card">
            <h3>🌿 Plantas / infusiones</h3>
            ${rec.plants
              .map(
                (p) => `
              <div style="margin-bottom:.85rem;">
                <strong>${p.name}</strong>
                <p class="text-small" style="margin:.15rem 0;">${p.how}</p>
                <p class="text-small text-muted" style="margin:0;">${p.why || ""}</p>
                ${p.caution ? `<p class="text-small" style="color:var(--color-warning); margin:.15rem 0 0;">⚠ ${p.caution}</p>` : ""}
              </div>`
              )
              .join("")}
          </section>`
        : ""
    }

    ${
      rec.essentialOils.length
        ? `<section class="card">
            <h3>💧 Aceites esenciales</h3>
            ${rec.essentialOils
              .map(
                (o) => `
              <div style="margin-bottom:.85rem;">
                <strong>${o.name}</strong>
                <p class="text-small" style="margin:.15rem 0;">Uso: ${o.use} · Dilución: ${o.dilution}</p>
                ${o.caution ? `<p class="text-small" style="color:var(--color-warning); margin:.15rem 0 0;">⚠ ${o.caution}</p>` : ""}
              </div>`
              )
              .join("")}
          </section>`
        : ""
    }

    <div class="disclaimer">
      <strong>Aviso</strong>
      ${rec.disclaimers.general}
      <ul style="margin:.5rem 0 0;">
        ${rec.disclaimers.essentialOilSafety.map((d) => `<li>${d}</li>`).join("")}
      </ul>
    </div>
  `;
}
