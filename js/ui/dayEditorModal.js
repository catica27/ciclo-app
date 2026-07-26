// Modal para registrar/editar/borrar los datos de un día concreto.
import { getEntry, saveEntry, deleteEntry, emptyEntry } from "../storage/cycleRepository.js";
import { SYMPTOMS } from "../core/symptoms.js";
import { formatHuman } from "../core/dateUtils.js";

const BLEEDING_OPTIONS = [
  { id: "none", label: "Sin sangrado" },
  { id: "spotting", label: "Manchado" },
  { id: "light", label: "Leve" },
  { id: "moderate", label: "Moderado" },
  { id: "heavy", label: "Abundante" },
];

const MUCUS_OPTIONS = [
  { id: "", label: "Sin registrar" },
  { id: "dry", label: "Seco" },
  { id: "sticky", label: "Pegajoso" },
  { id: "creamy", label: "Cremoso" },
  { id: "watery", label: "Acuoso" },
  { id: "egg_white", label: "Clara de huevo" },
];

export async function openDayEditor(date, { onSaved, showAdvancedFertility = false } = {}) {
  const existing = (await getEntry(date)) || emptyEntry(date);
  const entry = structuredClone(existing);
  entry.bleeding = entry.bleeding || { present: false, intensity: null };

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="day-modal-title">
      <div class="modal__header">
        <h2 id="day-modal-title" style="margin:0;text-transform:capitalize;">${formatHuman(date)}</h2>
        <button type="button" class="icon-button" id="btn-close-modal" aria-label="Cerrar">✕</button>
      </div>

      <div class="field">
        <label id="bleeding-label">Sangrado</label>
        <div class="chip-group" role="group" aria-labelledby="bleeding-label" id="bleeding-group">
          ${BLEEDING_OPTIONS.map(
            (o) => `<button type="button" class="chip" data-bleeding="${o.id}" aria-pressed="${
              (entry.bleeding.intensity || "none") === o.id
            }">${o.label}</button>`
          ).join("")}
        </div>
      </div>

      <div class="field">
        <label id="symptoms-label">Síntomas</label>
        <div class="chip-group" role="group" aria-labelledby="symptoms-label" id="symptoms-group">
          ${SYMPTOMS.map(
            (s) => `<button type="button" class="chip" data-symptom="${s.id}" aria-pressed="${entry.symptoms.includes(
              s.id
            )}">${s.emoji} ${s.label}</button>`
          ).join("")}
        </div>
      </div>

      ${
        showAdvancedFertility
          ? `
      <div class="field">
        <label for="mucus-select">Flujo cervical</label>
        <select id="mucus-select">
          ${MUCUS_OPTIONS.map((o) => `<option value="${o.id}" ${entry.cervicalMucus === o.id ? "selected" : ""}>${o.label}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label for="temp-input">Temperatura basal (°C)</label>
        <input type="number" id="temp-input" step="0.01" min="34" max="42" value="${entry.basalTemperature ?? ""}">
      </div>
      <div class="field">
        <label for="ovtest-select">Test de ovulación</label>
        <select id="ovtest-select">
          <option value="" ${!entry.ovulationTest ? "selected" : ""}>Sin registrar</option>
          <option value="negative" ${entry.ovulationTest === "negative" ? "selected" : ""}>Negativo</option>
          <option value="positive" ${entry.ovulationTest === "positive" ? "selected" : ""}>Positivo</option>
        </select>
      </div>`
          : ""
      }

      <div class="field">
        <label for="notes-input">Notas</label>
        <textarea id="notes-input" placeholder="Notas libres...">${entry.notes || ""}</textarea>
      </div>

      <div style="display:flex; gap:.5rem; flex-wrap:wrap;">
        <button type="button" class="btn btn--block" id="btn-save">Guardar</button>
        <button type="button" class="btn btn--secondary btn--block" id="btn-delete">Borrar registro del día</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector("#btn-close-modal").addEventListener("click", close);

  backdrop.querySelector("#bleeding-group").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-bleeding]");
    if (!chip) return;
    const value = chip.dataset.bleeding;
    entry.bleeding = { present: value !== "none", intensity: value === "none" ? null : value };
    backdrop.querySelectorAll("[data-bleeding]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
  });

  backdrop.querySelector("#symptoms-group").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-symptom]");
    if (!chip) return;
    const id = chip.dataset.symptom;
    const pressed = chip.getAttribute("aria-pressed") === "true";
    chip.setAttribute("aria-pressed", String(!pressed));
    if (pressed) {
      entry.symptoms = entry.symptoms.filter((s) => s !== id);
    } else {
      entry.symptoms.push(id);
    }
  });

  backdrop.querySelector("#btn-save").addEventListener("click", async () => {
    entry.notes = backdrop.querySelector("#notes-input").value;
    if (showAdvancedFertility) {
      entry.cervicalMucus = backdrop.querySelector("#mucus-select").value || null;
      const tempVal = backdrop.querySelector("#temp-input").value;
      entry.basalTemperature = tempVal ? parseFloat(tempVal) : null;
      entry.ovulationTest = backdrop.querySelector("#ovtest-select").value || null;
    }
    await saveEntry(entry);
    close();
    onSaved?.();
  });

  backdrop.querySelector("#btn-delete").addEventListener("click", async () => {
    await deleteEntry(date);
    close();
    onSaved?.();
  });
}
