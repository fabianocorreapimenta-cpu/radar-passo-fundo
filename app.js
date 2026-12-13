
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


async function loadHomeDashboard() {
  const root = document.querySelector('#home-metrics');
  if (!root) return;
  const setMetric = (name, value) => {
    const target = root.querySelector('[data-metric="' + name + '"]');
    if (target) target.textContent = value;
  };
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    const [members, proposals, votes, latestBudget] = await Promise.all([
      supabase.from('council_members').select('id', { count: 'exact', head: true }).eq('is_published', true),
      supabase.from('legislative_items').select('id', { count: 'exact', head: true }).eq('is_published', true),
      supabase.from('votes').select('id', { count: 'exact', head: true }).eq('is_published', true),
      supabase.from('budget_summary_entries').select('exercise_year, through_month, period_type, organ_label, paid, official_url, portal_updated_at').eq('is_published', true).order('exercise_year', { ascending: false }).order('through_month', { ascending: false }).limit(100)
    ]);
    if (members.error) throw members.error;
    if (proposals.error) throw proposals.error;
    if (votes.error) throw votes.error;
    if (latestBudget.error) throw latestBudget.error;

    setMetric('members', Number(members.count || 0).toLocaleString('pt-BR'));
    setMetric('proposals', Number(proposals.count || 0).toLocaleString('pt-BR'));
    setMetric('votes', Number(votes.count || 0).toLocaleString('pt-BR'));

    const budgetRows = latestBudget.data || [];
    if (budgetRows.length) {
      const newest = budgetRows[0];
      const snapshot = budgetRows.filter(row =>
        row.exercise_year === newest.exercise_year &&
        row.through_month === newest.through_month &&
        row.period_type === newest.period_type
      );
      const paid = snapshot.reduce((sum, row) => sum + Number(row.paid || 0), 0);
      setMetric('paid', new Intl.NumberFormat('pt-BR', {
        style: 'currency', currency: 'BRL', maximumFractionDigits: 0,
        notation: paid >= 1000000000 ? 'compact' : 'standard'
      }).format(paid));
      const monthNames = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
      const period = root.querySelector('[data-metric="paid-period"]');
      if (period) period.textContent = 'Acumulado até ' + monthNames[newest.through_month - 1] + '/' + newest.exercise_year;
    } else {
      setMetric('paid', 'Sem dados');
      const period = root.querySelector('[data-metric="paid-period"]');
      if (period) period.textContent = 'Nenhum período publicado';
    }
  } catch (error) {
    console.error('Erro ao carregar indicadores iniciais:', error);
    const note = document.querySelector('#home-data-note');
    if (note) note.textContent = 'Não foi possível atualizar os indicadores agora. Consulte as fontes oficiais para verificar os dados.';
  }
}
loadHomeDashboard();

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

    // Recupera a sigla partidária do registro público mais recente de cada vereador.
    const { data: terms, error: termsError } = await supabase
      .from('council_member_terms')
      .select('council_member_id, party, start_date, created_at')
      .eq('is_published', true)
      .not('party', 'is', null)
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (termsError) throw termsError;

    const partyByMember = new Map();
    (terms || []).forEach(term => {
      if (!partyByMember.has(term.council_member_id) && term.party) {
        partyByMember.set(term.council_member_id, term.party);
      }
    });

    const partyLabels = {
      'Progressistas': 'PP',
      'União Brasil': 'UNIÃO',
      'Cidadania': 'CIDADANIA',
      'Podemos': 'PODE',
      'NOVO': 'NOVO',
      'PSD': 'PSD',
      'PSDB': 'PSDB',
      'PL': 'PL',
      'PT': 'PT',
      'MDB': 'MDB',
      'PSB': 'PSB',
      'PDT': 'PDT'
    };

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

    // Busca a filiação partidária mais recente publicada para cada vereador.
    const { data: terms, error: termsError } = await supabase
      .from('council_member_terms')
      .select('council_member_id, party, start_date, created_at')
      .eq('is_published', true)
      .not('party', 'is', null)
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (termsError) throw termsError;

    const partyByMember = new Map();
    (terms || []).forEach(term => {
      if (!partyByMember.has(term.council_member_id) && term.party) {
        partyByMember.set(term.council_member_id, term.party);
      }
    });

    const partyLabels = {
      'Progressistas': 'PP',
      'União Brasil': 'UNIÃO',
      'Cidadania': 'CIDADANIA',
      'Podemos': 'PODE',
      'NOVO': 'NOVO',
      'PSD': 'PSD',
      'PSDB': 'PSDB',
      'PL': 'PL',
      'PT': 'PT',
      'MDB': 'MDB',
      'PSB': 'PSB',
      'PDT': 'PDT'
    };

    container.replaceChildren();

    if (!data || data.length === 0) {
      container.textContent = 'Nenhum dado orçamentário publicado.';
      return;
    }

    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril',
      'Maio', 'Junho', 'Julho', 'Agosto',
      'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    const formatMoney = value =>
      new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      }).format(Number(value || 0));

    // Pesquisa por órgão
    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.placeholder = 'Pesquisar órgão...';
    searchInput.setAttribute('aria-label', 'Pesquisar órgão');

    Object.assign(searchInput.style, {
      width: '100%',
      padding: '14px',
      margin: '16px 0',
      border: '1px solid #d8dee8',
      borderRadius: '8px',
      boxSizing: 'border-box'
    });

    container.appendChild(searchInput);

    // Filtro de exercício
    const yearSelect = document.createElement('select');
    yearSelect.setAttribute('aria-label', 'Filtrar por exercício');

    Object.assign(yearSelect.style, {
      width: '100%',
      padding: '12px',
      margin: '0 0 12px',
      border: '1px solid #d8dee8',
      borderRadius: '8px'
    });

    const years = [...new Set(
      data.map(item => Number(item.exercise_year))
    )].sort((a, b) => b - a);

    years.forEach(year => {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = `Exercício ${year}`;
      yearSelect.appendChild(option);
    });

    container.appendChild(yearSelect);

    // Filtro de mês
    const monthSelect = document.createElement('select');
    monthSelect.setAttribute('aria-label', 'Filtrar por mês');

    Object.assign(monthSelect.style, {
      width: '100%',
      padding: '12px',
      margin: '0 0 16px',
      border: '1px solid #d8dee8',
      borderRadius: '8px'
    });

    container.appendChild(monthSelect);

    const resultCount = document.createElement('p');
    Object.assign(resultCount.style, {
      color: '#64748b',
      fontSize: '14px',
      margin: '0 0 12px'
    });
    container.appendChild(resultCount);

    const period = document.createElement('p');
    container.appendChild(period);

    // Cria os cartões dos indicadores
    const cards = document.createElement('div');

    Object.assign(cards.style, {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
      gap: '16px',
      margin: '24px 0'
    });

    const indicators = [
      'Orçamento atualizado',
      'Total empenhado',
      'Total liquidado',
      'Total pago'
    ];

    const amountElements = [];
    const progressBars = [];

    indicators.forEach((label, index) => {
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
      amount.textContent = formatMoney(0);
      amount.style.fontSize = '21px';
      amount.style.color = '#10243b';

      amountElements.push(amount);
      card.append(heading, amount);

      if (index > 0) {
        const percentageText = document.createElement('small');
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
          width: '0%',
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

    // Cria a tabela
    const table = document.createElement('table');

    Object.assign(table.style, {
      width: '100%',
      borderCollapse: 'collapse'
    });

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    [
      'Órgão',
      'Orçamento atualizado',
      'Empenhado',
      'Liquidado',
      'Pago'
    ].forEach(label => {
      const th = document.createElement('th');
      th.textContent = label;

      Object.assign(th.style, {
        padding: '12px',
        textAlign: 'left',
        borderBottom: '2px solid #e1e5eb'
      });

      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    table.appendChild(tbody);
    container.appendChild(table);

    // Fonte oficial
    const source = document.createElement('p');
    container.appendChild(source);

    // Preenche os meses disponíveis para cada exercício
    function populateMonths(year, preferredMonth) {
      const months = [...new Set(
        data
          .filter(item => Number(item.exercise_year) === Number(year))
          .map(item => Number(item.through_month))
      )].sort((a, b) => a - b);

      monthSelect.replaceChildren();

      months.forEach(month => {
        const option = document.createElement('option');
        option.value = month;
        option.textContent = monthNames[month - 1];
        monthSelect.appendChild(option);
      });

      const selectedMonth = months.includes(preferredMonth)
        ? preferredMonth
        : months[months.length - 1];

      if (selectedMonth !== undefined) {
        monthSelect.value = String(selectedMonth);
      }
    }

    // Atualiza todos os dados conforme os filtros
    function renderBudget() {
      const selectedYear = Number(yearSelect.value);
      const selectedMonth = Number(monthSelect.value);

      const monthData = data.filter(item =>
        Number(item.exercise_year) === selectedYear &&
        Number(item.through_month) === selectedMonth
      );

      const term = searchInput.value
        .trim()
        .toLocaleLowerCase('pt-BR');

      const filteredData = monthData.filter(item =>
        item.organ_label
          .toLocaleLowerCase('pt-BR')
          .includes(term)
      );

      period.textContent =
        `Exercício ${selectedYear} | Dados até ${monthNames[selectedMonth - 1]}`;

      // Calcula somente os órgãos do mês selecionado
      const totals = filteredData.reduce((acc, item) => {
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

      const values = [
        totals.budget,
        totals.committed,
        totals.liquidated,
        totals.paid
      ];

      amountElements.forEach((element, index) => {
        element.textContent = formatMoney(values[index]);
      });

      progressBars.forEach((bar, index) => {
        const percentage = totals.budget > 0
          ? (values[index + 1] / totals.budget) * 100
          : 0;

        bar.percentageText.textContent =
          `${percentage.toFixed(1).replace('.', ',')}% do orçamento`;

        bar.fill.style.width =
          `${Math.min(percentage, 100)}%`;
      });

      // Atualiza a tabela
      tbody.replaceChildren();

      filteredData.forEach(item => {
        const tr = document.createElement('tr');

        [
          item.organ_label,
          formatMoney(item.updated_budget),
          formatMoney(item.committed),
          formatMoney(item.liquidated),
          formatMoney(item.paid)
        ].forEach(value => {
          const td = document.createElement('td');
          td.textContent = value;

          Object.assign(td.style, {
            padding: '12px',
            borderBottom: '1px solid #e1e5eb'
          });

          tr.appendChild(td);
        });

        tbody.appendChild(tr);
      });

      resultCount.textContent =
        `Mostrando ${filteredData.length} de ${monthData.length} órgãos`;

      source.replaceChildren();

      if (monthData.length > 0 && monthData[0].official_url) {
        const link = document.createElement('a');
        link.href = monthData[0].official_url;
        link.textContent =
          'Consultar Portal da Transparência da Prefeitura';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        source.appendChild(link);
      }
    }

    // Seleciona inicialmente o exercício mais recente
    yearSelect.value = String(years[0]);

    const latestMonth = Math.max(
      ...data
        .filter(item => Number(item.exercise_year) === years[0])
        .map(item => Number(item.through_month))
    );

    populateMonths(years[0], latestMonth);
    renderBudget();

    // Eventos dos filtros
    yearSelect.addEventListener('change', () => {
      populateMonths(Number(yearSelect.value));
      renderBudget();
    });

    monthSelect.addEventListener('change', renderBudget);
    searchInput.addEventListener('input', renderBudget);

    console.log(
      'Radar: execução orçamentária carregada:',
      data.length,
      'registros'
    );

  } catch (error) {
    console.error('Erro ao carregar orçamento:', error);

    container.textContent =
      'Não foi possível carregar os dados orçamentários.';
  }
}


loadBudgetSummary();

// VEREADORES: cartões compactos e acessíveis
async function loadCouncilMembers() {
  const container = document.querySelector('#council-members-list');
  if (!container) return;

  container.textContent = 'Carregando vereadores...';

  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    const { data, error } = await supabase
      .from('council_members')
      .select('id, full_name, biography, photo_url, status, representation_type')
      .eq('is_published', true)
      .order('full_name');

    if (error) throw error;

    // Carrega o partido mais recente publicado para cada vereador.
    const { data: terms, error: termsError } = await supabase
      .from('council_member_terms')
      .select('council_member_id, party, start_date, created_at')
      .eq('is_published', true)
      .not('party', 'is', null)
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (termsError) throw termsError;

    const partyByMember = new Map();
    (terms || []).forEach(term => {
      if (!partyByMember.has(term.council_member_id) && term.party) {
        partyByMember.set(term.council_member_id, term.party);
      }
    });

    const partyLabels = {
      'Progressistas': 'PP',
      'União Brasil': 'UNIÃO',
      'Cidadania': 'CIDADANIA',
      'Podemos': 'PODE',
      'NOVO': 'NOVO',
      'PSD': 'PSD',
      'PSDB': 'PSDB',
      'PL': 'PL',
      'PT': 'PT',
      'MDB': 'MDB',
      'PSB': 'PSB',
      'PDT': 'PDT'
    };

    container.replaceChildren();

    if (!data || data.length === 0) {
      container.textContent = 'Nenhum vereador publicado.';
      return;
    }

    const toolbar = document.createElement('div');
    toolbar.className = 'council-toolbar';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'council-search';
    search.placeholder = 'Buscar vereador pelo nome...';
    search.setAttribute('aria-label', 'Buscar vereador pelo nome');
    const count = document.createElement('p');
    count.className = 'council-count';
    toolbar.append(search, count);

    const grid = document.createElement('div');
    grid.className = 'council-grid';
    container.append(toolbar, grid);

    const statusLabels = {
      em_exercicio: 'Em exercício',
      licenciado: 'Licenciado',
      fora_exercicio: 'Fora do exercício'
    };
    const representationLabels = { titular: 'Titular', suplente: 'Suplente' };

    const cards = data.map(member => {
      const card = document.createElement('article');
      card.className = 'council-card';

      const portrait = document.createElement('div');
      portrait.className = 'council-portrait';

      const partyName = partyByMember.get(member.id);
      const partyLabel = partyName ? (partyLabels[partyName] || partyName.toLocaleUpperCase('pt-BR')) : '';
      if (partyLabel) {
        const partyBadge = document.createElement('span');
        partyBadge.className = 'council-party-badge';
        partyBadge.textContent = partyLabel;
        portrait.appendChild(partyBadge);
      }

      if (member.photo_url) {
        const photo = document.createElement('img');
        photo.src = member.photo_url;
        photo.alt = `Retrato de ${member.full_name}`;
        photo.loading = 'lazy';
        photo.decoding = 'async';
        photo.onerror = () => {
          photo.remove();
          portrait.classList.add('no-photo');
          portrait.textContent = 'Foto indisponível';
        };
        portrait.appendChild(photo);
      } else {
        portrait.classList.add('no-photo');
        portrait.textContent = 'Foto não cadastrada';
      }

      const content = document.createElement('div');
      content.className = 'council-card-content';

      const name = document.createElement('h3');
      name.textContent = member.full_name;

      const metadata = document.createElement('div');
      metadata.className = 'council-meta';

      const status = document.createElement('span');
      status.className = 'council-status';
      status.textContent = statusLabels[member.status] || 'Situação não informada';
      status.classList.add(member.status || 'unknown');

      const representation = document.createElement('span');
      representation.className = 'council-representation';
      representation.textContent = representationLabels[member.representation_type] || 'Vínculo não confirmado';

      metadata.append(status, representation);
      content.append(name, metadata);

      if (member.biography && member.biography.trim()) {
        const details = document.createElement('details');
        details.className = 'council-details';
        const summary = document.createElement('summary');
        summary.textContent = 'Ver informações';
        const bio = document.createElement('p');
        bio.textContent = member.biography;
        details.append(summary, bio);
        content.appendChild(details);
      }

      card.append(portrait, content);
      card.classList.add('council-card-link');
      card.tabIndex = 0;
      card.setAttribute('role', 'link');
      card.setAttribute('aria-label', `Ver perfil de ${member.full_name}`);
      const openProfile = () => {
        window.location.href = `vereador.html?id=${encodeURIComponent(member.id)}`;
      };
      card.addEventListener('click', event => {
        if (event.target.closest('details, summary')) return;
        openProfile();
      });
      card.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openProfile();
        }
      });
      card.dataset.searchName = member.full_name.toLocaleLowerCase('pt-BR');
      return card;
    });

    function renderCards() {
      const term = search.value.trim().toLocaleLowerCase('pt-BR');
      const visible = cards.filter(card => card.dataset.searchName.includes(term));
      grid.replaceChildren(...visible);
      count.textContent = `${visible.length} de ${data.length} vereadores`;
      if (!visible.length) {
        const empty = document.createElement('p');
        empty.className = 'council-empty';
        empty.textContent = 'Nenhum vereador encontrado.';
        grid.appendChild(empty);
      }
    }

    search.addEventListener('input', renderCards);
    renderCards();
    console.log('Radar: vereadores carregados:', data.length);
  } catch (error) {
    console.error('Erro ao carregar vereadores:', error);
    container.textContent = 'Não foi possível carregar os vereadores.';
  }
}

loadCouncilMembers();
