// Vista principal: calendario mensual con codificación por fase, predicciones,
// o (en embarazo) seguimiento por semana de gestación.
import { getAllEntries } from "../storage/cycleRepository.js";
import { fullCycleAnalysis, getPhaseForDate, computeGestationalAge } from "../core/cycleCalculator.js";
import { getLifeStageConfig } from "../core/lifeStage.js";
import { todayISO, parseISODate, toISODate, daysInMonth, formatHuman } from "../core/dateUtils.js";
import { openDayEditor } from "./dayEditorModal.js";

const PHASE_LABELS = {
  menstrual: "Menstrual",
  follicular: "Folicular",
  ovulatory: "Ovulatoria",
  luteal: "Lútea",
};

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

let viewedYear, viewedMonth; // 0-indexed month, persiste mientras la pestaña está abierta

function ensureViewedMonthInit() {
  if (viewedYear == null) {
    const t = parseISODate(todayISO());
    viewedYear = t.getFullYear();
    viewedMonth = t.getMonth();
  }
}

export async function render(container, ctx) {
  ensureViewedMonthInit();
  const { profile } = ctx;
  const stageConfig = getLifeStageConfig(profile.lifeStage);

  if (stageConfig.calendarMode === "gestational") {
    return renderGestational(container, ctx);
  }
  return renderCycleCalendar(container, ctx, stageConfig);
}

async function renderGestational(container, ctx) {
  const { profile } = ctx;
  const today = todayISO();
  let gestational = null;
  if (profile.pregnancy?.lmpDate) {
    gestational = computeGestationalAge(profile.pregnancy.lmpDate, "lmp", today);
  }

  container.innerHTML = `
    <section class="card">
      <h2>Seguimiento de embarazo</h2>
      ${
        gestational
          ? `
        <div class="stat-grid">
          <div class="stat-card"><div class="stat-card__value">${gestational.weeks}s ${gestational.days}d</div><div class="stat-card__label">Edad gestacional</div></div>
          <div class="stat-card"><div class="stat-card__value">${gestational.trimester}º</div><div class="stat-card__label">Trimestre</div></div>
        </div>
        <p class="text-muted">Fecha probable de parto (estimada): <strong>${formatHuman(gestational.estimatedDueDate)}</strong></p>
      `
          : `<p class="text-muted">Registra la fecha de tu última regla en Ajustes para ver tu semana de gestación.</p>`
      }
      <button class="btn btn--block" id="btn-log-today" type="button">Registrar cómo te sientes hoy</button>
    </section>
    <div id="stage-education"></div>
  `;

  container.querySelector("#btn-log-today").addEventListener("click", () => {
    openDayEditor(today, { onSaved: () => render(container, ctx) });
  });

  renderStageEducationBlurb(container.querySelector("#stage-education"), profile.lifeStage);
}

async function renderCycleCalendar(container, ctx, stageConfig) {
  const { profile } = ctx;
  const entries = await getAllEntries();
  const analysis = fullCycleAnalysis(entries, profile);
  const today = todayISO();

  container.innerHTML = `
    ${stageConfig.showPredictions ? renderStatsCard(analysis, profile.lifeStage) : ""}
    <section class="card">
      <div class="calendar-header">
        <button class="icon-button" id="btn-prev-month" aria-label="Mes anterior">‹</button>
        <h2 id="calendar-month-label"></h2>
        <button class="icon-button" id="btn-next-month" aria-label="Mes siguiente">›</button>
      </div>
      <div class="calendar-legend" id="calendar-legend"></div>
      <div class="calendar-grid" id="calendar-grid" role="grid"></div>
    </section>
    <div id="stage-education"></div>
  `;

  renderLegend(container.querySelector("#calendar-legend"), stageConfig);
  renderGrid(container, ctx, analysis, stageConfig, today);

  container.querySelector("#btn-prev-month").addEventListener("click", () => {
    viewedMonth -= 1;
    if (viewedMonth < 0) { viewedMonth = 11; viewedYear -= 1; }
    renderGrid(container, ctx, analysis, stageConfig, today);
  });
  container.querySelector("#btn-next-month").addEventListener("click", () => {
    viewedMonth += 1;
    if (viewedMonth > 11) { viewedMonth = 0; viewedYear += 1; }
    renderGrid(container, ctx, analysis, stageConfig, today);
  });

  renderStageEducationBlurb(container.querySelector("#stage-education"), profile.lifeStage);
}

function renderStatsCard(analysis, lifeStage) {
  const { predictions, averages } = analysis;
  if (!predictions) {
    return `<section class="card"><p class="text-muted">Registra tu primer sangrado en el calendario para empezar a ver predicciones.</p></section>`;
  }
  return `
    <section class="card">
      <h2>Resumen</h2>
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-card__value">${formatHuman(predictions.nextPeriodStart, { day: "numeric", month: "short" })}</div><div class="stat-card__label">Próxima menstruación (estimada)</div></div>
        <div class="stat-card"><div class="stat-card__value">${formatHuman(predictions.ovulationEstimate, { day: "numeric", month: "short" })}</div><div class="stat-card__label">Ovulación (estimada)</div></div>
        <div class="stat-card"><div class="stat-card__value">${averages.averageCycleLength} días</div><div class="stat-card__label">Duración promedio de ciclo</div></div>
        <div class="stat-card"><div class="stat-card__value">${averages.averagePeriodLength} días</div><div class="stat-card__label">Duración promedio de sangrado</div></div>
      </div>
      <p class="text-small text-muted">Ventana fértil estimada: ${formatHuman(predictions.fertileWindowStart, { day: "numeric", month: "short" })} – ${formatHuman(predictions.fertileWindowEnd, { day: "numeric", month: "short" })}. Estas son estimaciones basadas en tu historial, no una garantía.</p>
    </section>
  `;
}

function renderLegend(el, stageConfig) {
  if (stageConfig.calendarMode === "symptom_only") {
    el.innerHTML = `<span class="calendar-legend__item"><span class="calendar-legend__dot" style="background:var(--color-accent)"></span>Día con registro</span>`;
    return;
  }
  el.innerHTML = Object.entries(PHASE_LABELS)
    .map(
      ([key, label]) =>
        `<span class="calendar-legend__item"><span class="calendar-legend__dot phase-${key}"></span>${label}</span>`
    )
    .join("");
}

function renderGrid(container, ctx, analysis, stageConfig, today) {
  const grid = container.querySelector("#calendar-grid");
  const label = container.querySelector("#calendar-month-label");
  const monthDate = new Date(viewedYear, viewedMonth, 1);
  label.textContent = monthDate.toLocaleDateString("es-ES", { month: "long", year: "numeric" });

  const firstWeekday = (monthDate.getDay() + 6) % 7; // lunes=0
  const totalDays = daysInMonth(viewedYear, viewedMonth);

  let cells = WEEKDAYS.map((w) => `<div class="calendar-grid__weekday">${w}</div>`).join("");

  for (let i = 0; i < firstWeekday; i++) {
    cells += `<div class="calendar-day calendar-day--empty"></div>`;
  }

  for (let day = 1; day <= totalDays; day++) {
    const date = toISODate(new Date(viewedYear, viewedMonth, day));
    const isToday = date === today;
    const entry = analysis.entryByDate[date];
    let phaseClass = "";
    if (stageConfig.calendarMode !== "symptom_only") {
      const phase = getPhaseForDate(date, analysis);
      phaseClass = phase ? `phase-${phase}` : "phase-none";
    }
    const hasData = entry && (entry.bleeding?.present || entry.symptoms?.length || entry.notes);
    cells += `
      <button type="button" class="calendar-day ${phaseClass} ${isToday ? "calendar-day--today" : ""}"
        data-date="${date}" aria-label="${formatHuman(date)}${isToday ? ", hoy" : ""}">
        ${day}
        ${hasData ? `<span class="calendar-day__dot" aria-hidden="true"></span>` : ""}
      </button>`;
  }

  grid.innerHTML = cells;
  grid.querySelectorAll("[data-date]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const showAdvanced = stageConfig.highlightFertility;
      openDayEditor(btn.dataset.date, {
        showAdvancedFertility: showAdvanced,
        onSaved: () => render(container, ctx),
      });
    });
  });
}

async function renderStageEducationBlurb(el, lifeStage) {
  if (!el) return;
  try {
    const res = await fetch("data/lifeStages.json");
    const data = await res.json();
    const info = data[lifeStage];
    if (!info) return;
    el.innerHTML = `
      <section class="card">
        <h3>${info.title}</h3>
        ${info.body.slice(0, 1).map((p) => `<p>${p}</p>`).join("")}
        <a href="#education" class="text-small">Leer más en Aprende →</a>
      </section>
    `;
  } catch {
    /* contenido educativo opcional: si falla la carga, simplemente no se muestra */
  }
}
