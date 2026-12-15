(function () {
  const neighborhoods = new Set(
    (window.RADAR_LOCALIDADES?.items || [])
      .map(item => String(item.neighborhood || "").trim().toLocaleLowerCase("pt-BR"))
      .filter(Boolean)
  );
  const values = {
    "stat-demands": window.RADAR_LOCALIDADES?.items?.length,
    "stat-demands-feature": window.RADAR_LOCALIDADES?.items?.length,
    "stat-proposals": window.RADAR_PROPOSALS?.items?.length,
    "stat-neighborhoods": neighborhoods.size,
    "stat-sources": document.querySelectorAll(".source-list a").length
  };
  Object.entries(values).forEach(([id, value]) => {
    const node = document.getElementById(id);
    if (node && Number.isFinite(value)) node.textContent = String(value);
  });
})();
