
// RADAR PASSO FUNDO - Aplicação principal

const SUPABASE_URL = 'https://wltryzqpyfktvefilfgj.supabase.co';

const SUPABASE_KEY = 'sb_publishable_tP46G-ezYA8SuGezu1pQRA_vwPDhjrA';

// Menu de navegação
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Ano automático no rodapé
const year = document.querySelector('#year');

if (year) {
  year.textContent = new Date().getFullYear();
}

// Conexão e carregamento das fontes oficiais
async function loadSources() {
  const container = document.querySelector('#sources-list');

  if (!container) return;

  container.textContent = 'Conectando ao banco de dados...';

  try {
    const { createClient } = await import(
      'https://esm.sh/@supabase/supabase-js@2'
    );

    const supabase = createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    const { data, error } = await supabase
      .from('sources')
      .select('id, name, source_url, source_type, description, consulted_at')
      .eq('is_published', true)
      .order('name');

    if (error) throw error;

    container.replaceChildren();

    if (!data || data.length === 0) {
      container.textContent = 'Nenhuma fonte publicada no momento.';
      return;
    }

    data.forEach(source => {
      const card = document.createElement('article');
      card.className = 'source-card';

      Object.assign(card.style, {
        background: '#ffffff',
        border: '1px solid #e1e5eb',
        borderRadius: '12px',
        padding: '22px',
        marginBottom: '14px'
      });

      const title = document.createElement('h3');
      title.textContent = source.name;

      const description = document.createElement('p');
      description.textContent = source.description || '';

      const category = document.createElement('small');
      category.textContent =
        source.source_type === 'official'
          ? 'FONTE OFICIAL'
          : 'FONTE COMPLEMENTAR';

      const link = document.createElement('a');
      link.textContent = 'Acessar fonte oficial →';
      link.href = source.source_url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      card.append(title, category, description, link);

      container.appendChild(card);
    });

    console.log('Radar: fontes carregadas:', data.length);

  } catch (error) {
    console.error('Erro ao carregar fontes:', error);

    container.textContent =
      'Não foi possível carregar as fontes. Tente novamente mais tarde.';
  }
}

loadSources();

async function loadBudgetSummary() {
  const container = document.querySelector('#budget-summary');
  if (!container) return;

  container.textContent = 'Carregando execução orçamentária...';

  try {
    const { createClient } = await import(
      'https://esm.sh/@supabase/supabase-js@2'
    );

    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    const { data, error } = await supabase
      .from('budget_summary_entries')
      .select(`
        exercise_year,
        through_month,
        period_type,
        organ_label,
        updated_budget,
        committed,
        liquidated,
        paid,
        official_url,
        portal_updated_at
      `)
      .eq('is_published', true)
      .order('organ_label');

    if (error) throw error;

    container.replaceChildren();
const searchInput = document.createElement('input');

searchInput.type = 'search';
searchInput.placeholder = 'Pesquisar órgão...';
searchInput.setAttribute('aria-label', 'Pesquisar órgão');

searchInput.style.width = '100%';
searchInput.style.padding = '14px';
searchInput.style.margin = '16px 0';
searchInput.style.border = '1px solid #d8dee8';
searchInput.style.borderRadius = '8px';

container.appendChild(searchInput);    
    if (!data || data.length === 0) {
      
  container.textContent = 'Nenhum dado orçamentário publicado.';
      return;
    }
const yearSelect = document.createElement('select');
yearSelect.setAttribute('aria-label', 'Filtrar por exercício');

yearSelect.style.width = '100%';
yearSelect.style.padding = '12px';
yearSelect.style.margin = '0 0 16px';
yearSelect.style.border = '1px solid #d8dee8';
yearSelect.style.borderRadius = '8px';

const years = [...new Set(data.map(item => item.exercise_year))]
  .sort((a, b) => b - a);

years.forEach(year => {
  const option = document.createElement('option');
  option.value = year;
  option.textContent = `Exercício ${year}`;
  yearSelect.appendChild(option);
});

container.appendChild(yearSelect);
    const resultCount = document.createElement('p');

resultCount.style.color = '#64748b';
resultCount.style.fontSize = '14px';
resultCount.style.margin = '0 0 12px';

container.appendChild(resultCount);
    const first = data[0];

    const period = document.createElement('p');
    period.textContent =
      `Exercício ${first.exercise_year} | Dados até mês ${first.through_month}`;
    container.appendChild(period);

const totals = data.reduce((acc, item) => {
  acc.budget += Number(item.updated_budget || 0);
  acc.committed += Number(item.committed || 0);
  acc.liquidated += Number(item.liquidated || 0);
  acc.paid += Number(item.paid || 0);
  return acc;
}, {
  budget: 0,
  committed: 0,
  liquidated: 0,
  paid: 0
});

const cards = document.createElement('div');

cards.style.display = 'grid';
cards.style.gridTemplateColumns =
  'repeat(auto-fit, minmax(210px, 1fr))';
cards.style.gap = '16px';
cards.style.margin = '24px 0';

const formatIndicatorMoney = value =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);

const indicators = [
  ['Orçamento atualizado', totals.budget],
  ['Total empenhado', totals.committed],
  ['Total liquidado', totals.liquidated],
  ['Total pago', totals.paid]
];


const progressBars = [];

indicators.forEach(([label, value], index) => {
  const card = document.createElement('article');

  Object.assign(card.style, {
    background: '#ffffff',
    border: '1px solid #e1e5eb',
    borderRadius: '12px',
    padding: '20px'
  });

  const heading = document.createElement('p');
  heading.textContent = label;
  heading.style.color = '#64748b';

  const amount = document.createElement('h3');
  amount.textContent = formatIndicatorMoney(value);
  amount.style.fontSize = '21px';
  amount.style.color = '#10243b';

  card.append(heading, amount);

  if (index > 0) {
    const percentage = totals.budget > 0
      ? (value / totals.budget) * 100
      : 0;

    const percentageText = document.createElement('small');
    percentageText.textContent =
      `${percentage.toFixed(1).replace('.', ',')}% do orçamento`;
    percentageText.style.color = '#64748b';

    const track = document.createElement('div');
    Object.assign(track.style, {
      height: '8px',
      background: '#e8edf3',
      borderRadius: '8px',
      overflow: 'hidden',
      marginTop: '12px'
    });

    const fill = document.createElement('div');
    Object.assign(fill.style, {
      height: '100%',
      width: `${Math.min(percentage, 100)}%`,
      background: '#d65b50',
      borderRadius: '8px',
      transition: 'width 0.3s ease'
    });

    track.appendChild(fill);
    card.append(percentageText, track);

    progressBars.push({ percentageText, fill });
  }

  cards.appendChild(card);
});


container.appendChild(cards);

    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';

    const headers = [
      'Órgão',
      'Orçamento atualizado',
      'Empenhado',
      'Liquidado',
      'Pago'
    ];

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    headers.forEach(label => {
      const th = document.createElement('th');
      th.textContent = label;
      th.style.padding = '12px';
      th.style.textAlign = 'left';
      th.style.borderBottom = '2px solid #e1e5eb';
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');

    const money = value =>
      new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      }).format(Number(value || 0));

    data.forEach(item => {
      const tr = document.createElement('tr');

      [
        item.organ_label,
        money(item.updated_budget),
        money(item.committed),
        money(item.liquidated),
        money(item.paid)
      ].forEach(value => {
        const td = document.createElement('td');
        td.textContent = value;
        td.style.padding = '12px';
        td.style.borderBottom = '1px solid #e1e5eb';
        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    container.appendChild(table);

searchInput.addEventListener('input', () => {
  const term = searchInput.value
    .trim()
    .toLocaleLowerCase('pt-BR');

  const filteredData = data.filter(item =>
    item.organ_label.toLocaleLowerCase('pt-BR').includes(term)
  );

  // Filtra as linhas da tabela
  tbody.querySelectorAll('tr').forEach(row => {
    const orgao = row.cells[0].textContent
      .trim()
      .toLocaleLowerCase('pt-BR');

    row.style.display = orgao.includes(term) ? '' : 'none';
  });

  // Recalcula os totais conforme a pesquisa
  const filteredTotals = filteredData.reduce((acc, item) => {
    acc.budget += Number(item.updated_budget || 0);
    acc.committed += Number(item.committed || 0);
    acc.liquidated += Number(item.liquidated || 0);
    acc.paid += Number(item.paid || 0);
    return acc;
  }, {
    budget: 0,
    committed: 0,
    liquidated: 0,
    paid: 0
  });

  // Atualiza os quatro cartões
  const values = [
    filteredTotals.budget,
    filteredTotals.committed,
    filteredTotals.liquidated,
    filteredTotals.paid
  ];

  cards.querySelectorAll('article').forEach((card, index) => {
    const amount = card.querySelector('h3');
    if (amount) {
      amount.textContent = formatIndicatorMoney(values[index]);
    }
  });

progressBars.forEach((bar, index) => {
  const percentage = filteredTotals.budget > 0
    ? (values[index + 1] / filteredTotals.budget) * 100
    : 0;

  bar.percentageText.textContent =
    `${percentage.toFixed(1).replace('.', ',')}% do orçamento`;

  bar.fill.style.width = `${Math.min(percentage, 100)}%`;
});

  // Atualiza a quantidade de órgãos encontrados
  resultCount.textContent =
    `Mostrando ${filteredData.length} de ${data.length} órgãos`;
});

    const source = document.createElement('p');
    const link = document.createElement('a');

    link.href = first.official_url;
    link.textContent = 'Consultar Portal da Transparência da Prefeitura';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    source.appendChild(link);
    container.appendChild(source);

    console.log('Radar: registros orçamentários carregados:', data.length);

  } catch (error) {
    console.error('Erro ao carregar orçamento:', error);
    container.textContent =
      'Não foi possível carregar os dados orçamentários.';
  }
}

loadBudgetSummary();
