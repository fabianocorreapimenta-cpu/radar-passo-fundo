(function () {
  const catalog = window.RADAR_LOCALIDADES;
  const input = document.getElementById("locality-search");
  const results = document.getElementById("locality-results");
  const repeated = document.getElementById("repeat-results");
  if (!catalog || !input || !results || !repeated) return;

  const normalize = value => (value || "")
    .normalize("NFD").replace(/[\\u0300-\\u036f]/g, "")
    .toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g, " ").trim().replace(/\\s+/g, " ");

  function node(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = value;
    return element;
  }

  function link(url, label) {
    const a = node("a", "", label);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  function showRecord(item) {
    const card=node("article","locality-card");
    const top=node("div","locality-card-top");
    const title=node("h3","",item.title);
    const protocol=node("span","locality-protocol",item.protocol ? "Protocolo "+item.protocol : "Protocolo não identificado");
    top.append(title,protocol);

    const author=node("p","", "Autor: "+item.author);
    const place=node("p","locality-meta","Local: "+(item.neighborhood || "não identificado no registro")+(item.street ? " · "+item.street : ""));
    const category=node("p","locality-meta","Assunto: "+item.category);
    const date=node("p","locality-meta","Consta na agenda da sessão de "+item.sourceDate);
    const description=node("p","",item.description);
    card.append(top,author,place,category,description,date,link(item.sourceUrl,"Abrir documento oficial da Câmara ↗"));
    return card;
  }

  function renderResults() {
    const term=normalize(input.value);
    results.replaceChildren();
    if(term.length<2) {
      const empty=node("div","locality-empty");
      empty.append(node("strong","","Comece digitando um bairro ou uma rua."),node("span","","A busca aceita nomes de bairros, ruas, avenidas, praças e localidades mencionadas nos documentos."));
      results.appendChild(empty);
      return;
    }

    const found=catalog.items.filter(item=>normalize(item.searchText).includes(term));
    if(!found.length) {
      results.appendChild(node("div","locality-empty","Nenhum pedido encontrado para esse trecho nos registros atualmente catalogados."));
      return;
    }

    results.appendChild(node("p","locality-result-head",found.length+" pedido(s) encontrado(s)."));
    const list=node("div","locality-results-list");
    found.forEach(item=>list.appendChild(showRecord(item)));
    results.appendChild(list);
  }

  function renderRepeated() {
    const term=normalize(input.value);
    repeated.replaceChildren();
    const groups=catalog.repeatGroups.filter(group=>{
      if(term.length<2) return true;
      return normalize(group.street+" "+group.issue+" "+group.items.map(x=>[x.title,x.author,x.location].join(" ")).join(" "))
        .includes(term) || group.items.some(item=>normalize(item.title+" "+item.location).includes(term));
    });

    if(!groups.length) {
      repeated.appendChild(node("div","locality-empty","Não há pedidos do mesmo grupo de assunto identificados para esse local nos registros atuais."));
      return;
    }

    groups.forEach(group=>{
      const card=node("article","repeat-card");
      card.append(
        node("h3","",group.street),
        node("p","repeat-count",group.count+" pedidos do mesmo grupo: "+group.issue),
        node("p","","Datas na fonte: "+group.dates.join(", ")+". A data é da agenda da sessão, não a data individual de apresentação.")
      );
      if (group.dates.length === 1) {
        card.appendChild(node("p","", "Os registros aparecem na mesma agenda e se referem a números diferentes da rua. A base atual não mostra repetição em sessões ou datas distintas."));
      }
      const records=node("div","repeat-records");
      group.items.forEach(item=>{
        const record=node("div","repeat-record");
        record.append(
          node("strong","",(item.protocol ? item.protocol+" · " : "")+item.title),
          node("small","","Autor: "+item.author+" · Local informado: "+(item.location||"não identificado")+" · Agenda: "+item.sourceDate),
          link(item.sourceUrl,"Consultar registro oficial ↗")
        );
        records.appendChild(record);
      });
      card.appendChild(records);
      repeated.appendChild(card);
    });
  }

  input.addEventListener("input",()=>{renderResults();renderRepeated();});
  renderResults();
  renderRepeated();
})();