(function () {
  const catalog = window.RADAR_LOCALIDADES;
  const input = document.getElementById("locality-search");
  const results = document.getElementById("locality-results");
  const repeated = document.getElementById("repeat-results");
  const neighborhoodFilter = document.getElementById("locality-neighborhood-filter");
  const categoryFilter = document.getElementById("locality-category-filter");
  const quickFilters = document.getElementById("locality-quick-filters");
  const resetButton = document.getElementById("locality-reset-filters");
  const clearSearch = document.getElementById("locality-clear-search");
  const resultTitle = document.getElementById("locality-results-title");
  const hint = document.getElementById("locality-hint");

  if (!catalog || !input || !results || !repeated || !neighborhoodFilter || !categoryFilter) return;

  const normalize = value => (value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

  const make = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = value;
    return element;
  };

  const link = (url, label, className) => {
    const anchor = make("a", className || "", label);
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
  };

  const knownNeighborhoods = new Map();
  const categories = new Map();
  (catalog.items || []).forEach(item => {
    const name = (item.neighborhood || "").trim();
    if (name) knownNeighborhoods.set(name, (knownNeighborhoods.get(name) || 0) + 1);
    const category = (item.category || "").trim();
    if (category) categories.set(category, (categories.get(category) || 0) + 1);
  });

  const orderedNeighborhoods = [...knownNeighborhoods.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  const popularNeighborhoods = [...knownNeighborhoods.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
    .slice(0, 7)
    .map(([name]) => name);

  orderedNeighborhoods.forEach(([name, total]) => {
    const option = make("option", "", name + " (" + total + ")");
    option.value = name;
    neighborhoodFilter.appendChild(option);
  });

  [...categories.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
    .forEach(([name, total]) => {
      const option = make("option", "", name + " (" + total + ")");
      option.value = name;
      categoryFilter.appendChild(option);
    });

  function renderQuickFilters() {
    if (!quickFilters) return;
    quickFilters.replaceChildren();
    const all = make("button", "locality-chip" + (!neighborhoodFilter.value ? " active" : ""), "Todos");
    all.type = "button";
    all.setAttribute("aria-pressed", String(!neighborhoodFilter.value));
    all.addEventListener("click", () => {
      neighborhoodFilter.value = "";
      neighborhoodFilter.dispatchEvent(new Event("change", { bubbles: true }));
    });
    quickFilters.appendChild(all);

    popularNeighborhoods.forEach(name => {
      const chip = make("button", "locality-chip" + (neighborhoodFilter.value === name ? " active" : ""), name);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(neighborhoodFilter.value === name));
      chip.addEventListener("click", () => {
        neighborhoodFilter.value = name;
        neighborhoodFilter.dispatchEvent(new Event("change", { bubbles: true }));
      });
      quickFilters.appendChild(chip);
    });
  }

  function makeRecord(item) {
    const card = make("article", "locality-card");
    const top = make("div", "locality-card-top");
    const identity = make("div", "locality-card-identity");
    const title = make("h4", "", item.title || "Pedido sem título no catálogo");
    const protocol = make("span", "locality-protocol", item.protocol ? "Protocolo " + item.protocol : "Protocolo não identificado");
    top.append(identity, protocol);
    identity.append(title);

    const tags = make("div", "locality-card-tags");
    if (item.neighborhood) tags.appendChild(make("span", "locality-tag locality-tag-neighborhood", item.neighborhood));
    if (item.category) tags.appendChild(make("span", "locality-tag", item.category));

    const description = make("p", "locality-card-description", item.description || "Descrição não disponível no registro catalogado.");
    const metadata = make("div", "locality-card-meta");
    metadata.append(
      make("span", "", "Autoria: " + (item.author || "não identificada")),
      make("span", "", "Agenda: " + (item.sourceDate || "data não informada"))
    );

    const footer = make("div", "locality-card-footer");
    footer.append(link(item.sourceUrl, "Abrir documento oficial", "locality-source-link"));
    card.append(top, tags, description, metadata, footer);
    return card;
  }

  function currentItems() {
    const term = normalize(input.value);
    const neighborhood = neighborhoodFilter.value;
    const category = categoryFilter.value;
    return catalog.items.filter(item => {
      const text = normalize([
        item.title, item.description, item.category, item.author, item.neighborhood,
        item.street, item.protocol, item.searchText
      ].join(" "));
      const matchesText = !term || text.includes(term);
      const matchesNeighborhood = !neighborhood ||
        (neighborhood === "__unknown__" ? !item.neighborhood : item.neighborhood === neighborhood);
      const matchesCategory = !category || item.category === category;
      return matchesText && matchesNeighborhood && matchesCategory;
    });
  }

  function renderResults() {
    const found = currentItems();
    results.replaceChildren();
    results.setAttribute("aria-busy", "false");

    const filtersActive = Boolean(input.value.trim() || neighborhoodFilter.value || categoryFilter.value);
    const limit = filtersActive ? 12 : 6;
    const showingAll = results.dataset.showAll === "true";
    const visible = showingAll ? found : found.slice(0, limit);

    resultTitle.textContent = filtersActive ? "Pedidos que correspondem à busca" : "A cidade inteira";
    if (!found.length) {
      const empty = make("div", "locality-empty");
      empty.append(
        make("strong", "", "Nenhum pedido encontrado com esses filtros."),
        make("span", "", "Tente outro nome de rua, bairro ou assunto. A busca cobre apenas os registros atualmente catalogados.")
      );
      results.appendChild(empty);
      hint.textContent = "0 resultados no catálogo atual.";
      return;
    }

    visible.forEach(item => results.appendChild(makeRecord(item)));
    const stateText = showingAll || found.length <= limit
      ? "Exibindo " + visible.length + " de " + found.length + " pedido(s)."
      : "Exibindo " + visible.length + " de " + found.length + " pedido(s).";
    hint.textContent = stateText + (filtersActive ? " Os resultados refletem somente o catálogo atual." : " Comece por um bairro ou refine a consulta.");

    if (found.length > limit) {
      const button = make("button", "locality-show-more", showingAll ? "Mostrar menos" : "Ver todos os " + found.length + " pedidos");
      button.type = "button";
      button.addEventListener("click", () => {
        results.dataset.showAll = showingAll ? "false" : "true";
        renderResults();
      });
      results.appendChild(button);
    }
  }

  function renderRepeated() {
    const term = normalize(input.value);
    const neighborhood = neighborhoodFilter.value;
    const category = categoryFilter.value;
    repeated.replaceChildren();

    const groups = (catalog.repeatGroups || []).filter(group => {
      const groupItems = group.items || [];
      const text = normalize([
        group.street, group.issue,
        ...groupItems.flatMap(item => [item.title, item.author, item.location, item.protocol])
      ].join(" "));
      const textMatch = !term || text.includes(term);
      const neighborhoodMatch = !neighborhood || groupItems.some(item =>
        neighborhood === "__unknown__" ? !item.location : item.location === neighborhood
      );
      const categoryMatch = !category || normalize(group.issue) === normalize(category);
      return textMatch && neighborhoodMatch && categoryMatch;
    });

    if (!groups.length) {
      repeated.appendChild(make("p", "repeat-empty", "Nenhum grupo de pedidos semelhantes corresponde aos filtros atuais."));
      return;
    }

    groups.forEach(group => {
      const card = make("article", "repeat-card");
      const top = make("div", "repeat-card-top");
      top.append(
        make("h4", "", group.street),
        make("span", "repeat-count", group.count + " registros")
      );
      card.append(
        top,
        make("p", "repeat-count-label", "Assunto semelhante: " + group.issue),
        make("p", "repeat-caution", "Registros localizados na agenda de " + group.dates.join(", ") + ". Não demonstram repetição em datas distintas.")
      );

      const records = make("div", "repeat-records");
      group.items.forEach(item => {
        const record = make("div", "repeat-record");
        record.append(
          make("strong", "", (item.protocol ? item.protocol + " · " : "") + item.title),
          make("small", "", "Autoria: " + item.author + " · Bairro informado: " + (item.location || "não identificado")),
          link(item.sourceUrl, "Ver documento oficial ↗")
        );
        records.appendChild(record);
      });
      card.appendChild(records);
      repeated.appendChild(card);
    });
  }

  function renderSummary() {
    const total = document.getElementById("locality-total");
    const neighborhoodCount = document.getElementById("locality-neighborhood-count");
    const sourceDate = document.getElementById("locality-source-date");
    if (total) total.textContent = String(catalog.items.length);
    if (neighborhoodCount) neighborhoodCount.textContent = String(knownNeighborhoods.size);
    if (sourceDate) sourceDate.textContent = catalog.sourceDate || "Não informada";
  }

  function render() {
    results.dataset.showAll = "false";
    renderQuickFilters();
    renderResults();
    renderRepeated();
    renderSummary();
    if (clearSearch) clearSearch.hidden = !input.value;
    if (resetButton) resetButton.hidden = !(input.value || neighborhoodFilter.value || categoryFilter.value);
  }

  input.addEventListener("input", render);
  neighborhoodFilter.addEventListener("change", render);
  categoryFilter.addEventListener("change", render);
  if (clearSearch) clearSearch.addEventListener("click", () => {
    input.value = "";
    render();
    input.focus();
  });
  if (resetButton) resetButton.addEventListener("click", () => {
    input.value = "";
    neighborhoodFilter.value = "";
    categoryFilter.value = "";
    neighborhoodFilter.dispatchEvent(new Event("change", { bubbles: true }));
    input.focus();
  });

  render();
})();
