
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

// VEREADORES: carregamento dos perfis públicos
async function loadCouncilMembers() {
  const container = document.querySelector('#council-members-list');
  if (!container) return;

  container.textContent = 'Carregando vereadores...';

  try {
    const { createClient } = await import(
      'https://esm.sh/@supabase/supabase-js@2'
    );

    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    const { data, error } = await supabase
      .from('council_members')
      .select('id, full_name, biography, photo_url')
      .eq('is_published', true)
      .order('full_name');

    if (error) throw error;

    container.replaceChildren();

    if (!data || data.length === 0) {
      container.textContent = 'Nenhum vereador publicado.';
      return;
    }

    data.forEach(member => {
      const card = document.createElement('article');
      card.className = 'source-card';

      const name = document.createElement('h3');
      name.textContent = member.full_name;

      const bio = document.createElement('p');
      bio.textContent = member.biography || 'Biografia não cadastrada.';

      card.append(name, bio);

      if (member.photo_url) {
        const photo = document.createElement('img');
        photo.src = member.photo_url;
        photo.alt = `Foto de ${member.full_name}`;
        photo.style.maxWidth = '140px';
        photo.style.borderRadius = '10px';
        card.prepend(photo);
      }

      container.appendChild(card);
    });

  } catch (error) {
    console.error('Erro ao carregar vereadores:', error);
    container.textContent = 'Não foi possível carregar os vereadores.';
  }
}

loadCouncilMembers();


// BUSCA TERRITORIAL: bairros oficiais e demandas publicadas
async function loadNeighborhoodSearch() {
  const input = document.querySelector('#neighborhood-search');
  const quickContainer = document.querySelector('.quick-neighborhoods');
  const results = document.querySelector('#neighborhood-results');

  if (!input || !quickContainer || !results) return;

  try {
    const { createClient } = await import(
      'https://esm.sh/@supabase/supabase-js@2'
    );
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    results.textContent = 'Carregando bairros oficiais...';

    const { data: neighborhoods, error } = await supabase
      .from('neighborhoods')
      .select('id, name, description')
      .eq('is_published', true)
      .order('name');

    if (error) throw error;

    const sectorNumber = neighborhood => {
      const match = (neighborhood.description || '').match(/Setor urbano (\d+)/i);
      return match ? Number(match[1]) : 999;
    };

    const ordered = [...(neighborhoods || [])].sort(
      (a, b) => sectorNumber(a) - sectorNumber(b)
    );

    quickContainer.replaceChildren();
    const caption = document.createElement('span');
    caption.className = 'quick-caption';
    caption.textContent = 'Atalhos por setor';
    quickContainer.appendChild(caption);

    ordered.slice(0, 7).forEach(neighborhood => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quick-chip';
      button.textContent = neighborhood.name;
      button.addEventListener('click', () => {
        input.value = neighborhood.name;
        showNeighborhoodDemands(neighborhood).catch(error => {
          console.error('Erro ao consultar demandas:', error);
          emptyPanel('Não foi possível consultar as demandas.', 'Tente novamente mais tarde.');
        });
      });
      quickContainer.appendChild(button);
    });

    const emptyPanel = (title, message) => {
      const panel = document.createElement('div');
      panel.className = 'results-empty';
      const heading = document.createElement('strong');
      heading.textContent = title;
      const copy = document.createElement('span');
      copy.textContent = message;
      panel.append(heading, copy);
      results.replaceChildren(panel);
    };

    function appendDemandCard(demand) {
      const card = document.createElement('article');
      card.className = 'demand-result';

      const heading = document.createElement('h3');
      heading.textContent = demand.title || 'Pedido sem título cadastrado';
      card.appendChild(heading);

      if (demand.category || demand.requested_at || demand.official_protocol) {
        const meta = document.createElement('p');
        meta.className = 'demand-meta';
        const parts = [
          demand.category,
          demand.requested_at
            ? new Date(demand.requested_at + 'T12:00:00').toLocaleDateString('pt-BR')
            : null,
          demand.official_protocol
        ].filter(Boolean);
        meta.textContent = parts.join(' · ');
        card.appendChild(meta);
      }

      if (demand.description) {
        const description = document.createElement('p');
        description.textContent = demand.description;
        card.appendChild(description);
      }

      if (demand.evidence_url) {
        const link = document.createElement('a');
        link.href = demand.evidence_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Consultar documento ou evidência oficial ↗';
        card.appendChild(link);
      }

      results.appendChild(card);
    }

    async function showNeighborhoodDemands(neighborhood) {
      results.textContent = 'Consultando demandas publicadas...';

      const { data, error } = await supabase
        .from('demands')
        .select('id, title, description, category, status, requested_at, official_protocol, evidence_url')
        .eq('neighborhood_id', neighborhood.id)
        .eq('is_published', true)
        .order('requested_at', { ascending: false })
        .limit(30);

      if (error) throw error;

      results.replaceChildren();

      const heading = document.createElement('h3');
      heading.className = 'results-heading';
      heading.textContent = 'Demandas registradas em ' + neighborhood.name;
      results.appendChild(heading);

      if (!data || data.length === 0) {
        const panel = document.createElement('div');
        panel.className = 'results-empty';
        const title = document.createElement('strong');
        title.textContent = 'Ainda não há demandas validadas publicadas para este setor.';
        const note = document.createElement('span');
        note.textContent = 'Isso não significa que não existam pedidos na Câmara. Significa apenas que o Radar ainda não importou e validou registros associados a esta localidade.';
        panel.append(title, note);
        results.appendChild(panel);
        return;
      }

      const count = document.createElement('p');
      count.className = 'results-count';
      count.textContent = data.length + ' registro(s) publicado(s)';
      results.appendChild(count);
      data.forEach(appendDemandCard);
    }

    async function searchStreetDemands(term) {
      const escapedTerm = term.replace(/[\\%_]/g, '\\$&');
      const pattern = '%' + escapedTerm + '%';
      results.textContent = 'Procurando o texto nos pedidos publicados...';

      const fields = 'id, title, description, category, status, requested_at, official_protocol, evidence_url';
      const [titleResult, descriptionResult] = await Promise.all([
        supabase.from('demands').select(fields)
          .eq('is_published', true).ilike('title', pattern)
          .order('requested_at', { ascending: false }).limit(30),
        supabase.from('demands').select(fields)
          .eq('is_published', true).ilike('description', pattern)
          .order('requested_at', { ascending: false }).limit(30)
      ]);

      if (titleResult.error) throw titleResult.error;
      if (descriptionResult.error) throw descriptionResult.error;

      const unique = new Map();
      [...(titleResult.data || []), ...(descriptionResult.data || [])]
        .forEach(item => unique.set(item.id, item));
      const matches = [...unique.values()];

      results.replaceChildren();
      const heading = document.createElement('h3');
      heading.className = 'results-heading';
      heading.textContent = 'Busca por "' + term + '"';
      results.appendChild(heading);

      if (matches.length === 0) {
        const panel = document.createElement('div');
        panel.className = 'results-empty';
        const title = document.createElement('strong');
        title.textContent = 'Nenhum pedido publicado correspondeu à busca.';
        const note = document.createElement('span');
        note.textContent = 'A busca por rua depende de os documentos importados trazerem o endereço no título ou na descrição. A ausência de resultado no Radar não prova que a Câmara não recebeu pedidos.';
        panel.append(title, note);
        results.appendChild(panel);
        return;
      }

      const count = document.createElement('p');
      count.className = 'results-count';
      count.textContent = matches.length + ' registro(s) encontrado(s)';
      results.appendChild(count);
      matches.forEach(appendDemandCard);
    }

    function renderSuggestions() {
      const term = input.value.trim().toLocaleLowerCase('pt-BR');
      results.replaceChildren();

      if (!term) {
        emptyPanel(
          ordered.length + ' setores/bairros oficiais disponíveis',
          'Digite para filtrar a lista ou escolha um dos atalhos. Os pedidos aparecerão quando forem importados e validados.'
        );
        return;
      }

      const matches = ordered.filter(item =>
        item.name.toLocaleLowerCase('pt-BR').includes(term)
      );

      if (matches.length === 0) {
        emptyPanel(
          'Nenhum bairro com esse nome na lista oficial.',
          'Pressione Enter para procurar o texto nos títulos e descrições dos pedidos já publicados.'
        );
        return;
      }

      const list = document.createElement('div');
      list.className = 'neighborhood-match-list';

      matches.forEach(neighborhood => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'neighborhood-match';

        const name = document.createElement('strong');
        name.textContent = neighborhood.name;
        const detail = document.createElement('span');
        detail.textContent = neighborhood.description || 'Setor urbano oficial';
        button.append(name, detail);
        button.addEventListener('click', () => {
          showNeighborhoodDemands(neighborhood)
            .catch(error => {
              console.error('Erro ao consultar demandas:', error);
              emptyPanel('Não foi possível consultar as demandas.', 'Tente novamente mais tarde.');
            });
        });
        list.appendChild(button);
      });

      results.appendChild(list);
    }

    input.addEventListener('input', renderSuggestions);
    input.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();

      const term = input.value.trim();
      if (!term) return;

      const exact = ordered.find(item =>
        item.name.toLocaleLowerCase('pt-BR') === term.toLocaleLowerCase('pt-BR')
      );

      const action = exact
        ? showNeighborhoodDemands(exact)
        : searchStreetDemands(term);

      action.catch(error => {
        console.error('Erro na busca territorial:', error);
        emptyPanel('Não foi possível realizar a busca.', 'Verifique a conexão e tente novamente.');
      });
    });

    emptyPanel(
      ordered.length + ' setores/bairros oficiais disponíveis',
      'Digite para filtrar a lista ou escolha um dos atalhos. Os pedidos aparecerão quando forem importados e validados.'
    );

    console.log('Radar: lista territorial carregada:', ordered.length);

  } catch (error) {
    console.error('Erro ao carregar bairros oficiais:', error);
    const panel = document.createElement('div');
    panel.className = 'results-empty';
    const title = document.createElement('strong');
    title.textContent = 'Não foi possível carregar a lista de bairros.';
    const note = document.createElement('span');
    note.textContent = 'Tente novamente mais tarde.';
    panel.append(title, note);
    results.replaceChildren(panel);
  }
}

loadNeighborhoodSearch();
