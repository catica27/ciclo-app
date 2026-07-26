// Biblioteca de artículos educativos, filtrada por etapa de vida, + aviso legal.
export async function render(container, ctx) {
  const { profile } = ctx;
  const res = await fetch("data/education.json");
  const articles = await res.json();

  const relevant = articles.filter(
    (a) => a.tags.includes("general") || a.tags.includes(profile.lifeStage)
  );
  const redFlags = relevant.filter((a) => a.isRedFlag);
  const rest = relevant.filter((a) => !a.isRedFlag);

  container.innerHTML = `
    <section class="card">
      <h2>Aprende</h2>
      <p class="text-muted">Artículos breves sobre el ciclo, tu etapa actual y cuándo conviene consultar a un profesional.</p>
    </section>
    ${redFlags.map(renderArticle).join("")}
    ${rest.map(renderArticle).join("")}
    <section class="card">
      <h3>Aviso legal</h3>
      <p class="text-small text-muted">
        Ciclo es una aplicación informativa y educativa. No diagnostica condiciones médicas ni reemplaza la
        consulta, el diagnóstico o el tratamiento de un profesional de la salud. Ante dudas, síntomas
        intensos o cambios que te preocupen, consulta a tu médica o médico.
      </p>
    </section>
  `;
}

function renderArticle(article) {
  return `
    <section class="card" ${article.isRedFlag ? 'style="border-color:var(--color-danger);"' : ""}>
      <h3>${article.isRedFlag ? "⚠️ " : ""}${article.title}</h3>
      ${article.body.map((p) => `<p>${p}</p>`).join("")}
    </section>
  `;
}
