(() => {
  "use strict";

  const proposals = window.RADAR_PROPOSALS;
  const localities = window.RADAR_LOCALIDADES;
  const members = window.RADAR_DATA?.members || [];

  const totalNode = document.getElementById("insights-total");
  const authorsNode = document.getElementById("insights-authors");
  const topicsNode = document.getElementById("insights-topics");
  const neighborhoodsNode = document.getElementById("insights-neighborhoods");
  const scopeNode = document.getElementById("insights-scope");

  if (!totalNode || !authorsNode || !topicsNode || !neighborhoodsNode) return;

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
    .replace(/\s+/g, " ")
    .trim();

  const counts = items => {
    const map = new Map();
    items.forEach(value => {
      const label = String(value || "").trim();
      if (label) map.set(label, (map.get(label) || 0) + 1);
    });
    return [...map.entries()].sort((a, b) =>
      b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR")
    );
  };

  const profileByName = new Map(
    members.map(member => [normalize(member.name), member])
  );

  // URLs das fotos ligadas diretamente aos perfis oficiais da Câmara.
  const officialPortraits = new Map([
    ["iriel dallacort sachet", "https://camarapf.rs.gov.br/uploads/vereador/93931/media_Q0lL_Onrye43T1eaggLLQZiuDb1eG8pl.jpeg"],
    ["nharam vieira de carvalho", "https://www.camarapf.rs.gov.br/uploads/vereador/64180/media_SYcp8dXUvmvHYjCW43-xHft5sMV_csX0.jpg"],
    ["cicero martins", "https://www.camarapf.rs.gov.br/uploads/vereador/64110/media_LY_-ehCa8cwNNlPbls7n2egYHuy8PESZ.jpg"],
    ["ada cristina munaretto", "https://www.camarapf.rs.gov.br/uploads/vereador/64109/media_B-lIZA_4CEysW65IM_WzwbqzYOFbmsXq.jpg"],
    ["diego milani", "https://www.camarapf.rs.gov.br/uploads/vereador/85361/media_lkiCiVpdbrZzvR_94xGu2G219Q6rYudX.jpg"]
  ]);

  const initials = name => String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toLocaleUpperCase("pt-BR");

  function makeAvatar(name) {
    const avatar = make("span", "insights-avatar", initials(name));
    avatar.setAttribute("aria-hidden", "true");
    return avatar;
  }

  function makePortrait(name) {
    const src = officialPortraits.get(normalize(name));
    if (!src) return makeAvatar(name);

    const image = make("img", "insights-avatar insights-photo");
    image.src = src;
    image.alt = "Foto oficial de " + name;
    image.loading = "lazy";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => {
      image.replaceWith(makeAvatar(name));
    }, { once: true });
    return image;
  }

  function renderAuthors() {
    authorsNode.replaceChildren();
    const items = proposals?.items || [];
    const topAuthors = counts(items.map(item => item.author)).slice(0, 5);
    const max = topAuthors[0]?.[1] || 1;

    if (!topAuthors.length) {
      authorsNode.appendChild(make("p", "insights-empty", "Não há autoria identificada no catálogo atual."));
      return;
    }

    topAuthors.forEach(([name, total]) => {
      const member = profileByName.get(normalize(name));
      const row = make("div", "insights-author-row");
      const identity = make("div", "insights-author-identity");
      const avatar = makePortrait(name);

      const copy = make("span", "insights-author-copy");
      const nameNode = member?.profile
        ? make("a", "insights-author-name", name)
        : make("strong", "insights-author-name", name);
      if (member?.profile) {
        nameNode.href = member.profile;
        nameNode.target = "_blank";
        nameNode.rel = "noopener noreferrer";
        nameNode.title = "Abrir perfil oficial de " + name;
      }
      const party = make("small", "insights-author-party", member?.party || "Autoria no documento");
      copy.append(nameNode, party);
      identity.append(avatar, copy);

      const count = make("strong", "insights-count", total.toLocaleString("pt-BR"));
      row.append(identity, count);

      const track = make("span", "insights-bar-track");
      track.setAttribute("aria-hidden", "true");
      const fill = make("span", "insights-bar-fill");
      fill.style.width = (total / max * 100) + "%";
      track.appendChild(fill);

      const item = make("div", "insights-author-item");
      item.append(row, track);
      authorsNode.appendChild(item);
    });
  }

  function topicAbbreviation(topic) {
    const normalized = normalize(topic);
    if (normalized.includes("transito") || normalized.includes("mobilidade")) return "TR";
    if (normalized.includes("limpeza")) return "LU";
    if (normalized.includes("paviment")) return "PV";
    if (normalized.includes("agua") || normalized.includes("saneamento")) return "AS";
    if (normalized.includes("ilumin")) return "IP";
    if (normalized.includes("fiscal")) return "FU";
    if (normalized.includes("sinal")) return "SS";
    return "•";
  }

  function renderTopics() {
    topicsNode.replaceChildren();
    const items = localities?.items || [];
    const topTopics = counts(items.map(item => item.category)).slice(0, 5);

    if (!topTopics.length) {
      topicsNode.appendChild(make("p", "insights-empty", "Não há assuntos identificados nos pedidos catalogados."));
      return;
    }

    topTopics.forEach(([topic, total]) => {
      const button = make("button", "insights-action insights-topic-row");
      button.type = "button";
      button.setAttribute("aria-label", "Filtrar pedidos pelo assunto " + topic + ", " + total + " registros");
      const icon = make("span", "insights-topic-icon", topicAbbreviation(topic));
      icon.setAttribute("aria-hidden", "true");
      const label = make("span", "insights-action-label", topic);
      const count = make("strong", "insights-count", total.toLocaleString("pt-BR"));
      button.append(icon, label, count);
      button.addEventListener("click", () => {
        const select = document.getElementById("locality-category-filter");
        if (!select) return;
        select.value = topic;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        document.getElementById("pedidos-bairros")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      topicsNode.appendChild(button);
    });
  }

  function renderNeighborhoods() {
    neighborhoodsNode.replaceChildren();
    const items = localities?.items || [];
    const identified = items.filter(item => item.neighborhood && item.neighborhood.trim());
    const topNeighborhoods = counts(identified.map(item => item.neighborhood)).slice(0, 6);

    if (!topNeighborhoods.length) {
      neighborhoodsNode.appendChild(make("p", "insights-empty", "Não há bairros identificados nos pedidos atuais."));
      return;
    }

    topNeighborhoods.forEach(([name, total]) => {
      const button = make("button", "insights-action insights-neighborhood-row");
      button.type = "button";
      button.setAttribute("aria-label", "Filtrar bairro " + name + ", " + total + " registros");
      const icon = make("span", "insights-pin-icon", "⌖");
      icon.setAttribute("aria-hidden", "true");
      const label = make("span", "insights-action-label", name);
      const count = make("strong", "insights-count", total.toLocaleString("pt-BR"));
      button.append(icon, label, count);
      button.addEventListener("click", () => {
        const select = document.getElementById("locality-neighborhood-filter");
        if (!select) return;
        select.value = name;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        document.getElementById("pedidos-bairros")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      neighborhoodsNode.appendChild(button);
    });
  }

  function renderScope() {
    const proposalItems = proposals?.items || [];
    const localityItems = localities?.items || [];
    const sourceCounts = proposals?.sourceCounts || {};
    const sourceSummary = Object.entries(sourceCounts)
      .map(([label, total]) => total + (total === 1 ? " matéria da " : " matérias da ") + label)
      .join("; ");
    const identified = localityItems.filter(item => item.neighborhood && item.neighborhood.trim()).length;

    totalNode.textContent = proposalItems.length.toLocaleString("pt-BR");

    if (scopeNode) {
      scopeNode.textContent =
        sourceSummary + ". A análise territorial usa " + localityItems.length +
        " pedidos da agenda de " + (localities?.sourceDate || "data não informada") +
        "; " + identified + " têm bairro identificado. O catálogo não representa todo o histórico da Câmara. " +
        "As contagens são registros encontrados, não avaliação de desempenho.";
    }
  }

  renderAuthors();
  renderTopics();
  renderNeighborhoods();
  renderScope();
})();
