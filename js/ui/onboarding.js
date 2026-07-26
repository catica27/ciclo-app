// Selección inicial de etapa de vida. Se puede cambiar después desde Ajustes.
import { LIFE_STAGES } from "../core/lifeStage.js";
import { saveProfile } from "../storage/settingsRepository.js";
import { todayISO } from "../core/dateUtils.js";

export function render(container, { profile, onComplete }) {
  let selectedStage = profile.lifeStage;

  container.innerHTML = `
    <section class="card">
      <h1>Bienvenida a Ciclo</h1>
      <p class="text-muted">
        Tus datos se guardan solo en este dispositivo, nunca se envían a ningún servidor.
        Para empezar, contanos en qué etapa estás — puedes cambiarlo cuando quieras desde Ajustes.
      </p>
    </section>
    <section aria-label="Selecciona tu etapa de vida" class="stage-select-grid" id="stage-grid">
      ${LIFE_STAGES.map(
        (s) => `
        <button type="button" class="stage-card" data-stage="${s.id}" aria-pressed="false">
          <span class="stage-card__title">${s.label}</span>
        </button>`
      ).join("")}
    </section>
    <div id="extra-fields"></div>
    <button id="btn-continue" class="btn btn--block" type="button" disabled>Continuar</button>
  `;

  const grid = container.querySelector("#stage-grid");
  const extraFields = container.querySelector("#extra-fields");
  const btnContinue = container.querySelector("#btn-continue");

  function renderExtraFields() {
    if (selectedStage === "pregnant") {
      extraFields.innerHTML = `
        <div class="field">
          <label for="lmp-date">Fecha de última regla (aproximada)</label>
          <input type="date" id="lmp-date" max="${todayISO()}">
          <p class="hint">Se usa para estimar tu semana de gestación. Puedes ajustarla luego en Ajustes.</p>
        </div>`;
    } else {
      extraFields.innerHTML = "";
    }
  }

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".stage-card");
    if (!btn) return;
    selectedStage = btn.dataset.stage;
    grid.querySelectorAll(".stage-card").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    btnContinue.disabled = false;
    renderExtraFields();
  });

  btnContinue.addEventListener("click", async () => {
    const updated = { ...profile, lifeStage: selectedStage, onboardingCompleted: true };
    if (selectedStage === "pregnant") {
      const lmpInput = container.querySelector("#lmp-date");
      if (lmpInput?.value) {
        updated.pregnancy = { lmpDate: lmpInput.value, conceptionDate: null };
      }
    }
    await saveProfile(updated);
    onComplete();
  });
}
