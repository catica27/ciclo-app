// Ajustes: etapa de vida, recordatorios, privacidad, gestión de datos y flag premium (demo).
import { LIFE_STAGES } from "../core/lifeStage.js";
import { saveProfile } from "../storage/settingsRepository.js";
import { getAllEntries } from "../storage/cycleRepository.js";
import { dbClearAll } from "../storage/db.js";
import { requestNotificationPermission } from "../notifications/notificationManager.js";
import { hasFeature, PREMIUM_FEATURES } from "../core/featureFlags.js";

export async function render(container, ctx) {
  const { profile, refreshProfile, showToast } = ctx;

  container.innerHTML = `
    <section class="card">
      <h2>Tu etapa de vida</h2>
      <div class="field">
        <label for="stage-select">Etapa actual</label>
        <select id="stage-select">
          ${LIFE_STAGES.map((s) => `<option value="${s.id}" ${s.id === profile.lifeStage ? "selected" : ""}>${s.label}</option>`).join("")}
        </select>
      </div>
      <div id="pregnancy-field"></div>
    </section>

    <section class="card">
      <h2>Recordatorios</h2>
      <p class="text-small text-muted">Las notificaciones son locales: se generan en tu propio dispositivo, no se envía información a ningún servidor.</p>
      <div class="field">
        <label><input type="checkbox" id="reminder-period" ${profile.reminders.period.enabled ? "checked" : ""}> Avisarme antes de mi próxima menstruación</label>
      </div>
      <div class="field">
        <label for="reminder-period-days">Días de anticipación</label>
        <input type="number" id="reminder-period-days" min="0" max="10" value="${profile.reminders.period.daysBefore}">
      </div>
      <div class="field">
        <label><input type="checkbox" id="reminder-fertile" ${profile.reminders.fertileWindow.enabled ? "checked" : ""}> Avisarme al iniciar mi ventana fértil</label>
      </div>
      <div class="field">
        <label><input type="checkbox" id="reminder-medication" ${profile.reminders.medication.enabled ? "checked" : ""}> Recordatorio diario de anticonceptivo / medicación</label>
      </div>
      <div class="field">
        <label for="reminder-medication-time">Hora del recordatorio</label>
        <input type="time" id="reminder-medication-time" value="${profile.reminders.medication.time}">
      </div>
      <button class="btn btn--secondary btn--block" id="btn-enable-notifications" type="button">Activar permisos de notificación</button>
      <button class="btn btn--block" id="btn-save-reminders" type="button" style="margin-top:.75rem;">Guardar recordatorios</button>
    </section>

    <section class="card">
      <h2>Privacidad</h2>
      <p>
        Todos tus registros (sangrado, síntomas, notas, temperatura, etc.) se guardan únicamente en
        este dispositivo, usando IndexedDB del navegador. Nada se envía a ningún servidor ni se comparte
        con terceros.
      </p>
      <p class="text-small text-muted">
        Si en el futuro se ofrece sincronización en la nube (función premium), será opcional, deberás
        activarla explícitamente y tus datos viajarán cifrados.
      </p>
      <button class="btn btn--secondary btn--block" id="btn-export-data" type="button">Descargar mis datos (JSON)</button>
      <button class="btn btn--danger btn--block" id="btn-delete-data" type="button" style="margin-top:.5rem;">Borrar todos mis datos de este dispositivo</button>
    </section>

    <section class="card">
      <h2>Premium <span class="badge badge--premium">demo</span></h2>
      <p class="text-small text-muted">
        Aún no hay pagos integrados. Este interruptor es solo para previsualizar cómo se vería la app
        con funciones premium activas (exportar PDF, sincronización, predicciones avanzadas, biblioteca
        extendida).
      </p>
      <label><input type="checkbox" id="toggle-premium" ${profile.isPremium ? "checked" : ""}> Simular cuenta premium</label>
      <p class="text-small text-muted" style="margin-top:.5rem;">
        Exportar PDF para el médico: ${hasFeature(profile, PREMIUM_FEATURES.PDF_EXPORT) ? "disponible" : "requiere premium"}.
      </p>
    </section>

    <section class="card">
      <p class="text-small text-muted">
        Ciclo es una app informativa, no diagnostica ni reemplaza atención médica profesional.
      </p>
    </section>
  `;

  renderPregnancyField(container, profile);

  container.querySelector("#stage-select").addEventListener("change", (e) => {
    renderPregnancyField(container, { ...profile, lifeStage: e.target.value });
  });

  container.querySelector("#stage-select").insertAdjacentHTML(
    "afterend",
    `<button class="btn btn--block" id="btn-save-stage" type="button" style="margin-top:.5rem;">Guardar etapa</button>`
  );
  container.querySelector("#btn-save-stage").addEventListener("click", async () => {
    const lifeStage = container.querySelector("#stage-select").value;
    const lmpInput = container.querySelector("#lmp-date-input");
    const updated = { ...profile, lifeStage };
    if (lifeStage === "pregnant" && lmpInput?.value) {
      updated.pregnancy = { lmpDate: lmpInput.value, conceptionDate: null };
    }
    await saveProfile(updated);
    await refreshProfile();
    showToast("Etapa actualizada");
  });

  container.querySelector("#btn-enable-notifications").addEventListener("click", async () => {
    const granted = await requestNotificationPermission();
    showToast(granted ? "Notificaciones activadas" : "No se concedió el permiso de notificaciones");
  });

  container.querySelector("#btn-save-reminders").addEventListener("click", async () => {
    const updated = {
      ...profile,
      reminders: {
        period: {
          enabled: container.querySelector("#reminder-period").checked,
          daysBefore: parseInt(container.querySelector("#reminder-period-days").value, 10) || 0,
        },
        fertileWindow: { enabled: container.querySelector("#reminder-fertile").checked },
        medication: {
          enabled: container.querySelector("#reminder-medication").checked,
          time: container.querySelector("#reminder-medication-time").value || "09:00",
          frequency: "daily",
        },
      },
    };
    await saveProfile(updated);
    await refreshProfile();
    showToast("Recordatorios guardados");
  });

  container.querySelector("#btn-export-data").addEventListener("click", async () => {
    const entries = await getAllEntries();
    const blob = new Blob([JSON.stringify({ profile, entries }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ciclo-datos-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  container.querySelector("#btn-delete-data").addEventListener("click", async () => {
    const confirmed = window.confirm("Esto borrará permanentemente todos tus registros de este dispositivo. ¿Continuar?");
    if (!confirmed) return;
    await dbClearAll();
    await refreshProfile();
    showToast("Datos borrados");
    window.location.hash = "#calendar";
    window.location.reload();
  });

  container.querySelector("#toggle-premium").addEventListener("change", async (e) => {
    await saveProfile({ ...profile, isPremium: e.target.checked });
    await refreshProfile();
    render(container, ctx);
  });
}

function renderPregnancyField(container, profile) {
  const el = container.querySelector("#pregnancy-field");
  if (profile.lifeStage === "pregnant") {
    el.innerHTML = `
      <div class="field">
        <label for="lmp-date-input">Fecha de última regla</label>
        <input type="date" id="lmp-date-input" value="${profile.pregnancy?.lmpDate || ""}">
      </div>`;
  } else {
    el.innerHTML = "";
  }
}
