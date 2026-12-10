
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
