(function () {
  const values = {
    "stat-demands": window.RADAR_LOCALIDADES?.items?.length,
    "stat-proposals": window.RADAR_PROPOSALS?.items?.length,
    "stat-members": window.RADAR_DATA?.members?.length
  };
  Object.entries(values).forEach(([id, value]) => {
    const node = document.getElementById(id);
    if (node && Number.isFinite(value)) node.textContent = String(value);
  });
})();
