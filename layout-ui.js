(() => {
  const seats = 21;
  const initialMonthlySubsidy = 13812.44;
  const approvedIncrease = 0.0381;
  const monthsAtInitialRate = 14; // Jan/2025 a Feb/2026
  const monthsAtAdjustedRate = 9; // Mar/2026 a Nov/2026, assumption for estimate
  const adjustedMonthlySubsidy = Math.round(initialMonthlySubsidy * (1 + approvedIncrease) * 100) / 100;
  const regularMonths = monthsAtInitialRate + monthsAtAdjustedRate;
  const estimatedTotal = seats * (
    initialMonthlySubsidy * monthsAtInitialRate +
    adjustedMonthlySubsidy * monthsAtAdjustedRate
  );
  const monthlyTotal = seats * adjustedMonthlySubsidy;

  const money = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2
  });
  const compactMoney = value =>
    "R$ " + (value / 1000000).toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }) + " milhões";
  const compactThousands = value =>
    "R$ " + (value / 1000).toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }) + " mil";

  const values = {
    "stat-subsidy-total": compactMoney(estimatedTotal),
    "stat-seat-count": String(seats),
    "stat-subsidy-per-seat": compactThousands(adjustedMonthlySubsidy),
    "stat-subsidy-monthly-total": compactThousands(monthlyTotal),
    "stat-subsidy-months": String(regularMonths)
  };

  Object.entries(values).forEach(([id, value]) => {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  });
})();
