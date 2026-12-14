(function () {
  const root = document.getElementById("attendance-latest");
  const data = window.RADAR_ATTENDANCE;
  if (!root) return;

  if (!data || !data.latestMeeting || !Array.isArray(data.latestMeeting.present)) {
    root.innerHTML = '<div class="attendance-empty"><strong>Frequência individual ainda não consolidada.</strong><p>O Radar só exibirá listas de presença quando encontrar e validar o registro oficial da reunião. Não transforma ausência de informação em falta.</p><a href="https://www.camarapf.rs.gov.br/plenaria" target="_blank" rel="noopener noreferrer">Consultar reuniões e atas oficiais ↗</a></div>';
    return;
  }

  const meeting = data.latestMeeting;
  const date = meeting.date.split("-").reverse().join("/");
  const heading = document.createElement("div");
  heading.className = "attendance-meta";
  const title = document.createElement("strong");
  title.textContent = meeting.title;
  const detail = document.createElement("p");
  detail.textContent = date + " · " + meeting.presentCount + " nomes listados como presentes pela Câmara";
  const link = document.createElement("a");
  link.href = meeting.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Abrir registro oficial da reunião ↗";
  heading.append(title, detail, link);

  const listTitle = document.createElement("h3");
  listTitle.textContent = "Nomes que constam na lista oficial";
  const list = document.createElement("ul");
  list.className = "attendance-list";
  meeting.present.forEach(person => {
    const item = document.createElement("li");
    const anchor = document.createElement("a");
    anchor.href = person.profile;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = person.name;
    item.append(anchor);
    list.append(item);
  });

  const caveat = document.createElement("p");
  caveat.className = "attendance-caveat";
  caveat.textContent = "Esta é a relação publicada para uma reunião específica. Ela não representa percentual de presença, ranking ou histórico completo. A ausência de um nome nesta lista, isoladamente, não esclarece o motivo.";
  root.replaceChildren(heading, listTitle, list, caveat);
})();
