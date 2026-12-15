(function () {
  const catalog = window.RADAR_PROPOSALS;
  const mount = document.getElementById("proposal-groups");
  const search = document.getElementById("proposal-search");
  const count = document.getElementById("proposal-result-count");
  if (!catalog || !mount || !search || !count) return;

  const order = ["melhorias", "perguntas", "homenagens", "leis", "outros"];

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function makeSourceLink(item) {
    const link = element("a", "proposal-source", "Abrir documento oficial da Câmara ↗");
    link.href = item.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function makeProposal(item) {
    const details = element("details", "proposal-item");
    const summary = element("summary");
    const title = element("div", "proposal-title");
    title.append(
      element("strong", "", (item.number ? item.number + " · " : "") + item.title),
      element("small", "", item.author)
    );
    summary.append(title);
    const body = element("div", "proposal-body");
    body.append(
      element("p", "", item.description),
      element("p", "proposal-author", "Autoria registrada: " + item.author),
      element("p", "proposal-type", "Tipo no documento: " + item.formalType),
      element("p", "proposal-type", "Fonte: " + item.sourceLabel)
    );
    if (item.note && /não informa|não consta|sem resultado/i.test(item.note)) {
      body.append(element("p", "proposal-type", "Observação da agenda: " + item.note));
    }
    body.append(makeSourceLink(item));
    details.append(summary, body);
    return details;
  }

  function render() {
    const term = search.value.trim().toLocaleLowerCase("pt-BR");
    const filtered = catalog.items.filter(item => {
      const text = [
        item.number, item.title, item.description, item.author,
        item.formalType, catalog.groups[item.group].title
      ].join(" ").toLocaleLowerCase("pt-BR");
      return text.includes(term);
    });

    mount.replaceChildren();
    let visible = 0;

    order.forEach((key, index) => {
      const meta = catalog.groups[key];
      const items = filtered.filter(item => item.group === key);
      if (!items.length) return;

      const group = element("details", "proposal-group");
      if (!term && index === 0) group.open = true;

      const summary = element("summary");
      const heading = element("div", "group-heading");
      heading.append(
        element("strong", "", meta.title),
        element("small", "", meta.description)
      );
      summary.append(heading, element("span", "group-count", String(items.length)));
      const content = element("div", "group-items");
      items.forEach(item => content.appendChild(makeProposal(item)));
      group.append(summary, content);
      mount.appendChild(group);
      visible += items.length;
    });

    count.textContent = "Mostrando " + visible + " de " + catalog.total + " registros catalogados.";
    if (!visible) {
      mount.appendChild(element("p", "empty-state", "Nenhum registro encontrado para essa busca."));
    }
  }

  search.addEventListener("input", render);
  render();
})();