(() => {
  "use strict";
  const catalog = window.RADAR_PROPOSALS_2026;
  const list = document.getElementById("proposal-2026-list");
  const search = document.getElementById("proposal-2026-search");
  const status = document.getElementById("proposal-2026-status");
  const count = document.getElementById("proposal-2026-count");
  const more = document.getElementById("proposal-2026-more");
  const scope = document.getElementById("proposal-2026-scope");
  if (!catalog || !list || !search || !status || !count || !more) return;

  const pageSize = 8;
  let expanded = false;
  const items = [...catalog.items].sort((a, b) => b.date.localeCompare(a.date) || a.number.localeCompare(b.number, "pt-BR"));

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const normalize = value => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();

  const formatDate = date => {
    const [year, month, day] = date.split("-");
    return day + "/" + month + "/" + year;
  };

  const initials = name => String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toLocaleUpperCase("pt-BR");

  const portraitMap = new Map([
    ["iriel sachet", "https://camarapf.rs.gov.br/uploads/vereador/93931/media_Q0lL_Onrye43T1eaggLLQZiuDb1eG8pl.jpeg"],
    ["nharam carvalho", "https://www.camarapf.rs.gov.br/uploads/vereador/64180/media_SYcp8dXUvmvHYjCW43-xHft5sMV_csX0.jpg"],
    ["cicero martins", "https://www.camarapf.rs.gov.br/uploads/vereador/64110/media_LY_-ehCa8cwNNlPbls7n2egYHuy8PESZ.jpg"],
    ["ada cristina munaretto", "https://www.camarapf.rs.gov.br/uploads/vereador/64109/media_B-lIZA_4CEysW65IM_WzwbqzYOFbmsXq.jpg"],
    ["diego milani", "https://www.camarapf.rs.gov.br/uploads/vereador/85361/media_lkiCiVpdbrZzvR_94xGu2G219Q6rYudX.jpg"]
  ]);

  const keyName = name => normalize(name)
    .replace("dallacort sachet", "sachet")
    .replace("vieira de carvalho", "carvalho")
    .replace("gilmar joel fuga junior", "gilmar fuga junior");

  function makeAuthor(name) {
    const author = make("div", "recent-proposal-author");
    const photoUrl = portraitMap.get(keyName(name));
    if (photoUrl) {
      const img = make("img", "recent-proposal-avatar");
      img.src = photoUrl;
      img.alt = "";
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => {
        img.replaceWith(make("span", "recent-proposal-avatar recent-proposal-initials", initials(name)));
      }, { once: true });
      author.appendChild(img);
    } else {
      author.appendChild(make("span", "recent-proposal-avatar recent-proposal-initials", initials(name)));
    }
    const copy = make("span", "recent-proposal-author-copy");
    copy.append(
      make("strong", "", name || "Autoria não identificada"),
      make("small", "", "Autoria indicada na notícia oficial")
    );
    author.appendChild(copy);
    return author;
  }

  function makeCard(item) {
    const card = make("article", "recent-proposal-card");
    const icon = make("span", "recent-proposal-type-icon", item.type === "Projeto de Lei Complementar" ? "PLC" : item.type === "Projeto de Resolução" ? "PR" : item.type === "Moção" ? "MO" : "PL");
    icon.setAttribute("aria-hidden", "true");

    const content = make("div", "recent-proposal-content");
    const title = make("h4", "recent-proposal-title", item.title);
    const meta = make("div", "recent-proposal-meta");
    meta.append(
      make("span", "recent-proposal-number", item.type + " " + item.number),
      make("span", "recent-proposal-date", (item.sourceName || item.sourceKind || "Câmara Municipal") + " · " + formatDate(item.date))
    );

    const description = make("p", "recent-proposal-description", item.description);
    const bottom = make("div", "recent-proposal-bottom");
    const author = makeAuthor(item.author);
    const actionArea = make("div", "recent-proposal-actions");
    const badge = make("span", "recent-proposal-status status-" + item.statusGroup, item.status);
    const link = make("a", "recent-proposal-link", item.sourceKind === "Imprensa local" ? "Abrir notícia de origem ↗" : "Abrir na Câmara ↗");
    link.href = item.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    actionArea.append(badge, link);
    bottom.append(author, actionArea);
    content.append(title, meta, description, bottom);
    card.append(icon, content);
    return card;
  }

  function render() {
    const term = normalize(search.value);
    const group = status.value;
    const filtered = items.filter(item => {
      const searchable = normalize([
        item.number, item.type, item.title, item.description,
        item.author, item.party, item.status
      ].join(" "));
      return (!term || searchable.includes(term)) && (!group || item.statusGroup === group);
    });

    const visible = expanded ? filtered : filtered.slice(0, pageSize);
    list.replaceChildren();

    if (!visible.length) {
      list.appendChild(make("p", "recent-proposals-empty", "Nenhuma proposta encontrada para essa busca e situação."));
    } else {
      visible.forEach(item => list.appendChild(makeCard(item)));
    }

    count.textContent = "Exibindo " + visible.length + " de " + filtered.length +
      " registros localizados em notícias da Câmara e cobertura jornalística de 2026 (" + items.length + " no catálogo desta seleção).";

    more.hidden = filtered.length <= pageSize;
    more.textContent = expanded ? "Mostrar menos" : "Ver mais propostas";
    if (scope) {
      scope.textContent = "Seleção montada a partir de notícias da Câmara e cobertura local publicadas entre " +
        formatDate(catalog.items.reduce((min, item) => item.date < min ? item.date : min, catalog.items[0].date)) +
        " e " + formatDate(catalog.items.reduce((max, item) => item.date > max ? item.date : max, catalog.items[0].date)) +
        ". A data do card é a publicação da notícia, não necessariamente o protocolo da matéria. A seleção não representa o histórico integral de proposições de 2026.";
    }
  }

  search.addEventListener("input", () => { expanded = false; render(); });
  status.addEventListener("change", () => { expanded = false; render(); });
  more.addEventListener("click", () => { expanded = !expanded; render(); });

  render();
})();
