(() => {
  "use strict";

  const localities = window.RADAR_LOCALIDADES;
  const members = window.RADAR_DATA?.members || [];
  const neighborhoodFilter = document.getElementById("locality-neighborhood-filter");
  const categoryFilter = document.getElementById("locality-category-filter");

  const totalNode = document.getElementById("insights-total");
  const titleNode = document.getElementById("radar-insights-title");
  const descriptionNode = document.getElementById("radar-insights-description");
  const authorsNode = document.getElementById("insights-authors");
  const topicsNode = document.getElementById("insights-topics");
  const scopeNode = document.getElementById("insights-scope");

  if (!localities || !Array.isArray(localities.items) ||
      !totalNode || !titleNode || !authorsNode || !topicsNode) return;

  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  };

  const normalize = value => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ")
    .trim();

  const counts = values => {
    const map = new Map();
    values.forEach(value => {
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

  // Photos come from official Câmara profiles; missing entries use initials.
  const officialPortraits = new Map([
    ["iriel dallacort sachet", "https://camarapf.rs.gov.br/uploads/vereador/93931/media_Q0lL_Onrye43T1eaggLLQZiuDb1eG8pl.jpeg"],
    ["nharam vieira de carvalho", "https://www.camarapf.rs.gov.br/uploads/vereador/64180/media_SYcp8dXUvmvHYjCW43-xHft5sMV_csX0.jpg"],
    ["cicero martins", "https://www.camarapf.rs.gov.br/uploads/vereador/64110/media_LY_-ehCa8cwNNlPbls7n2egYHuy8PESZ.jpg"],
    ["ada cristina munaretto", "https://www.camarapf.rs.gov.br/uploads/vereador/64109/media_B-lIZA_4CEysW65IM_WzwbqzYOFbmsXq.jpg"],
    ["diego milani", "https://www.camarapf.rs.gov.br/uploads/vereador/85361/media_lkiCiVpdbrZzvR_94xGu2G219Q6rYudX.jpg"]
  ]);

  const initials = name => String(name || "")
    .split(/\s+/).filter(Boolean).slice(0, 2)
    .map(part => part[0]).join("").toLocaleUpperCase("pt-BR");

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
    image.addEventListener("error", () => image.replaceWith(makeAvatar(name)), { once: true });
    return image;
  }

  function renderAuthors(items) {
    authorsNode.replaceChildren();
    const authors = counts(items.map(item => item.author));
    const topAuthors = authors.slice(0, 5);
    const max = topAuthors[0]?.[1] || 1;

    if (!topAuthors.length) {
      authorsNode.appendChild(make("p", "insights-empty", "Nenhuma autoria foi identificada neste recorte."));
      return;
    }

    topAuthors.forEach(([name, total]) => {
      const member = profileByName.get(normalize(name));
      const row = make("div", "insights-author-row");
      const identity = make("div", "insights-author-identity");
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

      const party = make("small", "insights-author-party",
        member?.party || "Autoria indicada na agenda");
      copy.append(nameNode, party);
      identity.append(makePortrait(name), copy);

      const number = make("strong", "insights-count", total.toLocaleString("pt-BR"));
      row.append(identity, number);

      const track = make("span", "insights-bar-track");
      track.setAttribute("aria-hidden", "true");
      const fill = make("span", "insights-bar-fill");
      fill.style.width = (total / max * 100) + "%";
      track.appendChild(fill);

      const item = make("div", "insights-author-item");
      item.append(row, track);
      authorsNode.appendChild(item);
    });

    if (authors.length > topAuthors.length) {
      authorsNode.appendChild(make(
        "p", "insights-more-authors",
        "Mais " + (authors.length - topAuthors.length) +
          (authors.length - topAuthors.length === 1
            ? " autoria também consta neste recorte."
            : " autorias também constam neste recorte.")
      ));
    }
  }

  function topicAbbreviation(topic) {
    const normalized = normalize(topic);
    if (normalized.includes("transito") || normalized.includes("mobilidade")) return "TR";
    if (normalized.includes("limpeza")) return "LU";
    if (normalized.includes("paviment")) return "PV";
    if (normalized.includes("agua") || normalized.includes("saneamento") || normalized.includes("drenagem")) return "AS";
    if (normalized.includes("ilumin")) return "IP";
    if (normalized.includes("fiscal")) return "FU";
    if (normalized.includes("sinal")) return "SS";
    return "•";
  }

  function renderTopics(items) {
    topicsNode.replaceChildren();
    const topTopics = counts(items.map(item => item.category)).slice(0, 5);

    if (!topTopics.length) {
      topicsNode.appendChild(make("p", "insights-empty", "Nenhum assunto foi identificado neste recorte."));
      return;
    }

    topTopics.forEach(([topic, total]) => {
      const button = make("button", "insights-action insights-topic-row");
      button.type = "button";
      button.setAttribute("aria-label",
        "Filtrar pedidos pelo assunto " + topic + ", " + total + " registros");

      const icon = make("span", "insights-topic-icon", topicAbbreviation(topic));
      icon.setAttribute("aria-hidden", "true");
      const label = make("span", "insights-action-label", topic);
      const number = make("strong", "insights-count", total.toLocaleString("pt-BR"));
      button.append(icon, label, number);

      button.addEventListener("click", () => {
        if (!categoryFilter) return;
        categoryFilter.value = topic;
        categoryFilter.dispatchEvent(new Event("change", { bubbles: true }));
        document.getElementById("pedidos-bairros")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      topicsNode.appendChild(button);
    });
  }

  function render() {
    const selectedNeighborhood = neighborhoodFilter?.value || "";
    const items = selectedNeighborhood
      ? localities.items.filter(item => item.neighborhood === selectedNeighborhood)
      : localities.items.slice();

    totalNode.textContent = items.length.toLocaleString("pt-BR");
    titleNode.textContent = selectedNeighborhood
      ? "pedidos citam " + selectedNeighborhood
      : "pedidos territoriais identificados na cidade";

    if (descriptionNode) {
      descriptionNode.textContent = selectedNeighborhood
        ? "Autoria e assuntos calculados a partir dos pedidos com este bairro indicado na agenda oficial."
        : "Selecione um bairro para ver quem apresentou pedidos e quais assuntos aparecem nos registros.";
    }

    renderAuthors(items);
    renderTopics(items);

    if (scopeNode) {
      const identified = localities.items.filter(item =>
        item.neighborhood && item.neighborhood.trim()).length;
      const neighborhoods = new Set(localities.items
        .map(item => item.neighborhood).filter(Boolean)).size;
      if (selectedNeighborhood) {
        scopeNode.textContent =
          "Recorte de " + items.length + " pedido(s) com bairro identificado como " +
          selectedNeighborhood + ", na agenda de " + (localities.sourceDate || "data não informada") +
          ". A data é da agenda da sessão, não a data individual do protocolo. " +
          "Autoria e assuntos refletem somente os registros atualmente catalogados.";
      } else {
        scopeNode.textContent =
          "Base atual: " + localities.items.length + " pedidos da agenda de " +
          (localities.sourceDate || "data não informada") + "; " + identified +
          " têm bairro identificado, distribuídos por " + neighborhoods +
          " bairros. Os demais não têm bairro estruturado. A data é da agenda da sessão, " +
          "não a data individual de protocolo. Este recorte não representa todo o histórico da Câmara.";
      }
    }
  }

  neighborhoodFilter?.addEventListener("change", render);
  render();
})();