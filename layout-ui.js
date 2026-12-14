(function () {
  const values = {
    "stat-demands": window.RADAR_LOCALIDADES?.items?.length,
    "stat-proposals": window.RADAR_PROPOSALS?.items?.length,
    "stat-sources": document.querySelectorAll(".source-list a").length
  };
  Object.entries(values).forEach(([id, value]) => {
    const node = document.getElementById(id);
    if (node && Number.isFinite(value)) node.textContent = String(value);
  });
})();
