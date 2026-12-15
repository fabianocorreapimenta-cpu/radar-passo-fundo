(() => {
  "use strict";

  const root = document.querySelector("#budget-dashboard");
  if (!root) return;

  const SUPABASE_URL = "https://wltryzqpyfktvefilfgj.supabase.co";
  const SUPABASE_KEY = "sb_publishable_tP46G-ezYA8SuGezu1pQRA_vwPDhjrA";
  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril",
    "Maio", "Junho", "Julho", "Agosto",
    "Setembro", "Outubro", "Novembro", "Dezembro"
  ];
  const currency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2
  });

  const yearSelect = root.querySelector("#budget-year");
  const monthSelect = root.querySelector("#budget-month");
  const searchInput = root.querySelector("#budget-search");
  const sortSelect = root.querySelector("#budget-sort");
  const retryButton = root.querySelector("#budget-retry");
  const rowsContainer = root.querySelector("#budget-rows");
  const periodLabel = root.querySelector("#budget-period-label");
  const portalDate = root.querySelector("#budget-portal-date");
  const importedDate = root.querySelector("#budget-imported-date");
  const organCount = root.querySelector("#budget-organ-count");
  const resultsCount = root.querySelector("#budget-results-count");
  const status = root.querySelector("#budget-status");

  let periods = [];
  let selectedPeriod = null;

  function normalize(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR")
      .trim();
  }

  function formatMoney(value) {
    if (value === null || value === undefined || value === "") {
      return "Não informado";
    }
    const number = Number(value);
    return Number.isFinite(number) ? currency.format(number) : "Não informado";
  }

  function formatPercent(value) {
    if (value === null || value === undefined || value === "") {
      return "Não informado";
    }
    const number = Number(value);
    return Number.isFinite(number)
      ? number.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%"
      : "Não informado";
  }

  function formatDate(value) {
    if (!value) return "Não informado";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "Não informado";
    return parsed.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "America/Sao_Paulo"
    });
  }

  function makeOption(value, label) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = label;
    return option;
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  function buildPeriods(data) {
    const batches = new Map();

    data.forEach((row) => {
      const year = Number(row.exercise_year);
      const month = Number(row.through_month);
      const batchKey = row.import_id || year + "-" + month;
      const key = year + "-" + month;

      if (!batches.has(key)) batches.set(key, new Map());
      const group = batches.get(key);

      if (!group.has(batchKey)) {
        group.set(batchKey, {
          year,
          month,
          importId: batchKey,
          portalUpdatedAt: row.portal_updated_at,
          collectedAt: row.collected_at,
          rows: []
        });
      }

      const batch = group.get(batchKey);
      batch.rows.push(row);

      if (row.portal_updated_at && (!batch.portalUpdatedAt || row.portal_updated_at > batch.portalUpdatedAt)) {
        batch.portalUpdatedAt = row.portal_updated_at;
      }
      if (row.collected_at && (!batch.collectedAt || row.collected_at > batch.collectedAt)) {
        batch.collectedAt = row.collected_at;
      }
    });

    const latestByPeriod = [];
    batches.forEach((group) => {
      const candidates = [...group.values()].sort((a, b) => {
        const collectedDifference = Date.parse(b.collectedAt || "") - Date.parse(a.collectedAt || "");
        if (Number.isFinite(collectedDifference) && collectedDifference !== 0) return collectedDifference;
        return Date.parse(b.portalUpdatedAt || "") - Date.parse(a.portalUpdatedAt || "");
      });

      const latest = candidates[0];
      latest.rows.sort((a, b) => String(a.organ_label || "").localeCompare(String(b.organ_label || ""), "pt-BR"));
      latestByPeriod.push(latest);
    });

    return latestByPeriod.sort((a, b) => (b.year - a.year) || (b.month - a.month));
  }

  function populateYears() {
    const years = [...new Set(periods.map((period) => period.year))].sort((a, b) => b - a);
    yearSelect.replaceChildren(...years.map((year) => makeOption(year, String(year))));
    yearSelect.value = String(periods[0].year);
    populateMonths(periods[0].year, periods[0].month);
  }

  function populateMonths(year, preferredMonth) {
    const months = periods
      .filter((period) => period.year === Number(year))
      .sort((a, b) => b.month - a.month);

    monthSelect.replaceChildren(
      ...months.map((period) => makeOption(period.month, monthNames[period.month - 1]))
    );

    const selectedMonth = months.some((period) => period.month === Number(preferredMonth))
      ? Number(preferredMonth)
      : months[0]?.month;

    if (selectedMonth !== undefined) monthSelect.value = String(selectedMonth);
    selectedPeriod = months.find((period) => period.month === selectedMonth) || null;
    render();
  }

  function appendCell(row, value, className = "") {
    const cell = document.createElement("td");
    if (className) cell.className = className;
    cell.textContent = value;
    row.appendChild(cell);
    return cell;
  }

  function render() {
    if (!selectedPeriod) {
      rowsContainer.replaceChildren();
      const row = document.createElement("tr");
      appendCell(row, "Não há dados publicados para este período.", "budget-empty-cell");
      row.firstElementChild.colSpan = 6;
      rowsContainer.appendChild(row);
      return;
    }

    const searchTerm = normalize(searchInput.value);
    const filtered = selectedPeriod.rows.filter((item) =>
      normalize(item.organ_label).includes(searchTerm)
    );

    const sortBy = sortSelect.value;
    filtered.sort((a, b) => {
      if (sortBy === "organ") {
        return String(a.organ_label || "").localeCompare(String(b.organ_label || ""), "pt-BR");
      }
      const left = Number(a[sortBy]);
      const right = Number(b[sortBy]);
      const leftValid = Number.isFinite(left);
      const rightValid = Number.isFinite(right);
      if (!leftValid && !rightValid) return 0;
      if (!leftValid) return 1;
      if (!rightValid) return -1;
      return right - left;
    });

    rowsContainer.replaceChildren();

    if (!filtered.length) {
      const row = document.createElement("tr");
      appendCell(row, "Nenhum órgão encontrado com esse nome.", "budget-empty-cell");
      row.firstElementChild.colSpan = 6;
      rowsContainer.appendChild(row);
    } else {
      filtered.forEach((item) => {
        const row = document.createElement("tr");
        appendCell(row, item.organ_label || "Órgão não informado", "budget-organ-cell");
        appendCell(row, formatMoney(item.updated_budget));
        appendCell(row, formatMoney(item.committed));
        appendCell(row, formatMoney(item.liquidated));
        appendCell(row, formatMoney(item.paid));

        const percentCell = document.createElement("td");
        const percent = item.executed_percent === null || item.executed_percent === undefined
          ? null
          : Number(item.executed_percent);
        const percentLabel = document.createElement("span");
        percentLabel.className = "budget-percent-label";
        percentLabel.textContent = formatPercent(percent);
        percentCell.appendChild(percentLabel);

        if (Number.isFinite(percent)) {
          const track = document.createElement("span");
          track.className = "budget-progress-track";
          track.setAttribute("aria-hidden", "true");
          const fill = document.createElement("span");
          fill.className = "budget-progress-fill";
          fill.style.width = Math.max(0, Math.min(percent, 100)) + "%";
          track.appendChild(fill);
          percentCell.appendChild(track);
        }

        row.appendChild(percentCell);
        rowsContainer.appendChild(row);
      });
    }

    periodLabel.textContent = selectedPeriod.year + " · acumulado até " + monthNames[selectedPeriod.month - 1];
    portalDate.textContent = formatDate(selectedPeriod.portalUpdatedAt);
    importedDate.textContent = formatDate(selectedPeriod.collectedAt);
    organCount.textContent = String(selectedPeriod.rows.length);
    resultsCount.textContent =
      "Exibindo " + filtered.length + " de " + selectedPeriod.rows.length + " órgãos no período selecionado.";
    setStatus("Os valores são acumulados no exercício até o mês selecionado. A tabela reproduz os registros publicados no Radar.");
  }

  async function loadBudget() {
    retryButton.hidden = true;
    setStatus("Conectando à base pública de execução orçamentária…");
    rowsContainer.replaceChildren();

    try {
      const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
      const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

      const { data, error } = await supabase
        .from("budget_summary_entries")
        .select("import_id, exercise_year, through_month, period_type, organ_label, updated_budget, committed, liquidated, paid, executed_percent, portal_updated_at, collected_at")
        .eq("is_published", true)
        .order("exercise_year", { ascending: false })
        .order("through_month", { ascending: false });

      if (error) throw error;

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Ainda não há registros orçamentários publicados para consulta.");
      }

      periods = buildPeriods(data);
      if (!periods.length) {
        throw new Error("Não foi possível identificar períodos válidos na base orçamentária.");
      }

      populateYears();
      retryButton.hidden = true;
    } catch (error) {
      console.error("Radar: falha ao carregar execução orçamentária.", error);
      setStatus("Não foi possível carregar os dados. Tente novamente ou consulte diretamente o Portal da Transparência.", true);
      retryButton.hidden = false;
      rowsContainer.replaceChildren();
      const row = document.createElement("tr");
      appendCell(row, "Os dados não foram carregados. Use o botão “Tentar novamente” ou abra a fonte oficial.", "budget-empty-cell");
      row.firstElementChild.colSpan = 6;
      rowsContainer.appendChild(row);
    }
  }

  yearSelect.addEventListener("change", () => {
    populateMonths(Number(yearSelect.value));
  });
  monthSelect.addEventListener("change", () => {
    selectedPeriod = periods.find((period) =>
      period.year === Number(yearSelect.value) &&
      period.month === Number(monthSelect.value)
    ) || null;
    render();
  });
  searchInput.addEventListener("input", render);
  sortSelect.addEventListener("change", render);
  retryButton.addEventListener("click", loadBudget);

  loadBudget();
})();
