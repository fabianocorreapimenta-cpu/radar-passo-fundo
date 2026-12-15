(function () {
  const data = window.RADAR_DATA;
  const list = document.getElementById("council-list");
  const search = document.getElementById("search");
  const statusFilter = document.getElementById("status-filter");
  const resultCount = document.getElementById("result-count");
  const emptyState = document.getElementById("empty-state");

  if (!data || !list) return;

  const labels = {
    presence: {
      title: "Presença nas sessões",
      detail: "Total individual não consolidado nesta versão.",
      link: data.sources.meetings,
      linkText: "Consultar reuniões e atas ↗"
    },
    proposals: {
      title: "Propostas apresentadas",
      detail: "Consulte as matérias registradas no sistema legislativo.",
      link: data.sources.proposals,
      linkText: "Consultar propostas ↗"
    },
    votes: {
      title: "Como votou",
      detail: "Consulte atas e documentos de cada sessão.",
      link: data.sources.meetings,
      linkText: "Consultar votações e atas ↗"
    }
  };

  function makeLink(href, text, className) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = text;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    if (className) a.className = className;
    return a;
  }

  function makeCard(member) {
    const card = document.createElement("article");
    card.className = "council-card";

    const top = document.createElement("div");
    top.className = "card-top";

    const identity = document.createElement("div");
    const heading = document.createElement("h3");
    heading.className = "member-name";
    heading.appendChild(makeLink(member.profile, member.name));
    const party = document.createElement("p");
    party.className = "party";
    party.textContent = "Partido: " + member.party;
    identity.append(heading, party);

    const status = document.createElement("span");
    status.className = "status" + (member.status === "licenciado" ? " licensed" : "");
    status.textContent = member.status === "licenciado" ? "Licenciado" : "Titular";

    top.append(identity, status);

    const links = document.createElement("div");
    links.className = "member-links";

    Object.values(labels).forEach(item => {
      const row = document.createElement("div");
      row.className = "member-link";
      const copy = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = item.title;
      const small = document.createElement("small");
      small.textContent = item.detail;
      copy.append(strong, small);
      row.append(copy, makeLink(item.link, item.linkText, "open-link"));
      links.appendChild(row);
    });

    card.append(top, links);
    return card;
  }

  function render() {
    const term = search.value.trim().toLocaleLowerCase("pt-BR");
    const status = statusFilter.value;
    const members = data.members.filter(member => {
      const matchesText = (member.name + " " + member.party)
        .toLocaleLowerCase("pt-BR").includes(term);
      const matchesStatus = status === "todos" || member.status === status;
      return matchesText && matchesStatus;
    });

    list.replaceChildren();
    members.forEach(member => list.appendChild(makeCard(member)));
    resultCount.textContent = members.length + " de " + data.members.length + " nomes no cadastro local do Radar.";
    emptyState.hidden = members.length !== 0;
  }

  search.addEventListener("input", render);
  statusFilter.addEventListener("change", render);
  render();
})();