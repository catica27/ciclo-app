// Vista de histórico: duración de ciclos a lo largo del tiempo y regularidad.
import { getAllEntries } from "../storage/cycleRepository.js";
import { fullCycleAnalysis } from "../core/cycleCalculator.js";
import { formatHuman } from "../core/dateUtils.js";

const REGULARITY_LABELS = {
  sin_datos: "Aún sin suficientes datos",
  regular: "Tus ciclos han sido bastante regulares",
  algo_irregular: "Tus ciclos han variado moderadamente",
  irregular: "Tus ciclos han variado bastante entre sí",
};

export async function render(container, ctx) {
  const entries = await getAllEntries();
  const { cycles, averages } = fullCycleAnalysis(entries, ctx.profile);
  const completed = cycles.filter((c) => c.cycleLength != null);

  container.innerHTML = `
    <section class="card">
      <h2>Historial de ciclos</h2>
      ${
        completed.length
          ? `
        <p class="text-muted">${REGULARITY_LABELS[averages.regularity]}${
              averages.sampleSize ? ` (basado en tus últimos ${averages.sampleSize} ciclos).` : "."
            }</p>
        ${renderChart(completed)}
      `
          : `<p class="empty-state">Aún no hay suficientes ciclos completos para mostrar un gráfico. Sigue registrando tus sangrados en el calendario.</p>`
      }
    </section>
    <section class="card">
      <h3>Detalle por ciclo</h3>
      ${
        cycles.length
          ? `<ul style="list-style:none; padding:0; margin:0;">
              ${cycles
                .slice()
                .reverse()
                .map(
                  (c) => `
                <li style="display:flex; justify-content:space-between; padding:.5rem 0; border-bottom:1px solid var(--color-border);">
                  <span>${formatHuman(c.startDate, { day: "numeric", month: "short", year: "numeric" })}</span>
                  <span class="text-muted">${c.cycleLength ? `${c.cycleLength} días de ciclo` : "en curso"} · ${c.periodLength} días de sangrado</span>
                </li>`
                )
                .join("")}
            </ul>
            <p class="text-small text-muted" style="margin-top:.75rem;">Para editar o borrar un registro, ve al día correspondiente en el Calendario.</p>`
          : `<p class="empty-state">Todavía no hay registros de sangrado.</p>`
      }
    </section>
  `;
}

function renderChart(completed) {
  const width = Math.max(completed.length * 48, 240);
  const height = 160;
  const padding = 24;
  const maxLen = Math.max(...completed.map((c) => c.cycleLength), 35);
  const barWidth = 28;

  const bars = completed
    .map((c, i) => {
      const x = padding + i * 48;
      const barHeight = (c.cycleLength / maxLen) * (height - padding * 1.5);
      const y = height - padding - barHeight;
      return `
        <rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="4" fill="var(--color-primary)"></rect>
        <text x="${x + barWidth / 2}" y="${y - 6}" text-anchor="middle" font-size="11" fill="var(--color-text)">${c.cycleLength}</text>
      `;
    })
    .join("");

  return `
    <div class="timeline-chart">
      <svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Gráfico de duración de ciclos en días a lo largo del tiempo">
        <title>Duración de ciclos (días)</title>
        <line x1="${padding}" y1="${height - padding}" x2="${width}" y2="${height - padding}" stroke="var(--color-border)"></line>
        ${bars}
      </svg>
    </div>
  `;
}
