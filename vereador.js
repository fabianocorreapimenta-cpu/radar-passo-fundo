const SUPABASE_URL = 'https://wltryzqpyfktvefilfgj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tP46G-ezYA8SuGezu1pQRA_vwPDhjrA';

const state = document.querySelector('#profile-state');
const content = document.querySelector('#profile-content');
const params = new URLSearchParams(window.location.search);
const memberId = params.get('id');

const statusLabels = {
  em_exercicio: 'Em exercício',
  licenciado: 'Licenciado',
  fora_exercicio: 'Fora do exercício'
};
const representationLabels = { titular: 'Titular', suplente: 'Suplente' };

function addText(parent, tag, className, value) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = value;
  parent.appendChild(el);
  return el;
}
function formatDate(value) {
  if (!value) return 'Data não informada';
  const date = new Date(value + (value.length === 10 ? 'T12:00:00' : ''));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('pt-BR');
}
function showEmpty(id, message) {
  const el = document.querySelector(id);
  if (el) el.textContent = message;
}

async function initProfile() {
  if (!memberId) {
    state.textContent = 'Selecione um vereador na página inicial para consultar seu perfil.';
    return;
  }
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data: member, error } = await supabase
      .from('council_members')
      .select('id, full_name, biography, photo_url, status, representation_type, source_id')
      .eq('id', memberId)
      .eq('is_published', true)
      .maybeSingle();
    if (error) throw error;
    if (!member) {
      state.textContent = 'Este perfil não está disponível publicamente.';
      return;
    }

    document.title = member.full_name + ' | Radar Passo Fundo';
    document.querySelector('#profile-name').textContent = member.full_name;
    document.querySelector('#profile-bio').textContent = member.biography || 'Biografia ainda não cadastrada.';
    const photo = document.querySelector('#profile-photo');
    const photoEmpty = document.querySelector('#profile-photo-empty');
    if (member.photo_url) {
      photo.src = member.photo_url;
      photo.alt = 'Retrato de ' + member.full_name;
      photo.hidden = false;
      photoEmpty.hidden = true;
      photo.onerror = () => { photo.hidden = true; photoEmpty.hidden = false; };
    }

    const badges = document.querySelector('#profile-badges');
    addText(badges, 'span', 'council-status ' + (member.status || 'unknown'), statusLabels[member.status] || 'Situação não informada');
    addText(badges, 'span', 'council-representation', representationLabels[member.representation_type] || 'Vínculo não confirmado');

    const { data: terms, error: termsError } = await supabase
      .from('council_member_terms')
      .select('party, legislature, start_date, end_date, event_type, source_id')
      .eq('council_member_id', member.id)
      .eq('is_published', true)
      .order('start_date', { ascending: false, nullsFirst: false });
    if (termsError) throw termsError;
    const latestTerm = terms?.[0];
    document.querySelector('#profile-party-period').textContent = latestTerm
      ? [latestTerm.party, latestTerm.legislature, latestTerm.start_date ? 'Desde ' + formatDate(latestTerm.start_date) : ''].filter(Boolean).join(' · ')
      : 'Filiação partidária e período de mandato não informados.';

    const sourceIds = new Set();
    if (member.source_id) sourceIds.add(member.source_id);
    (terms || []).forEach(term => { if (term.source_id) sourceIds.add(term.source_id); });

    const { data: items, error: itemsError } = await supabase
      .from('legislative_items')
      .select('id, official_number, title, summary, item_type, filed_at, status, official_url, source_id')
      .eq('council_member_id', member.id)
      .eq('is_published', true)
      .order('filed_at', { ascending: false, nullsFirst: false });
    if (itemsError) throw itemsError;
    const itemBox = document.querySelector('#profile-items');
    itemBox.replaceChildren();
    if (!items?.length) {
      addText(itemBox, 'p', 'profile-empty', 'Ainda não há propostas publicadas e vinculadas a este vereador no Radar.');
    } else {
      items.forEach(item => {
        const card = document.createElement('article'); card.className = 'profile-record';
        addText(card, 'p', 'profile-record-meta', [item.item_type, item.official_number, formatDate(item.filed_at)].filter(Boolean).join(' · '));
        addText(card, 'h3', '', item.title || 'Matéria sem título');
        if (item.summary) addText(card, 'p', '', item.summary);
        addText(card, 'p', 'profile-record-status', item.status || 'Tramitação não informada');
        if (item.official_url) { const link = addText(card, 'a', 'profile-source-link', 'Consultar registro oficial ↗'); link.href = item.official_url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        itemBox.appendChild(card);
        if (item.source_id) sourceIds.add(item.source_id);
      });
    }

    const { data: votes, error: votesError } = await supabase
      .from('votes')
      .select('id, legislative_item_id, vote, voted_at, source_id')
      .eq('council_member_id', member.id)
      .eq('is_published', true)
      .order('voted_at', { ascending: false, nullsFirst: false });
    if (votesError) throw votesError;
    const voteBox = document.querySelector('#profile-votes');
    const summaryBox = document.querySelector('#profile-vote-summary');
    voteBox.replaceChildren(); summaryBox.replaceChildren();
    const counts = new Map();
    (votes || []).forEach(v => counts.set(v.vote, (counts.get(v.vote) || 0) + 1));
    if (!votes?.length) {
      addText(summaryBox, 'p', 'profile-empty', 'Nenhum voto individual publicado no Radar.');
      addText(voteBox, 'p', 'profile-empty', 'Os registros de votação deste vereador ainda não foram cadastrados.');
    } else {
      counts.forEach((count, vote) => {
        const stat = document.createElement('div'); stat.className = 'profile-stat';
        addText(stat, 'strong', '', String(count)); addText(stat, 'span', '', vote);
        summaryBox.appendChild(stat);
      });
      const itemIds = [...new Set(votes.map(v => v.legislative_item_id).filter(Boolean))];
      let itemMap = new Map();
      if (itemIds.length) {
        const { data: linkedItems, error: linkedError } = await supabase.from('legislative_items').select('id, official_number, title, official_url, source_id').in('id', itemIds);
        if (linkedError) throw linkedError;
        itemMap = new Map((linkedItems || []).map(item => [item.id, item]));
        (linkedItems || []).forEach(item => { if (item.source_id) sourceIds.add(item.source_id); });
      }
      votes.forEach(vote => {
        const item = itemMap.get(vote.legislative_item_id);
        const card = document.createElement('article'); card.className = 'profile-record';
        addText(card, 'p', 'profile-record-meta', formatDate(vote.voted_at));
        addText(card, 'h3', '', item?.title || item?.official_number || 'Matéria legislativa');
        addText(card, 'p', 'profile-vote-value', vote.vote || 'Voto não informado');
        if (item?.official_url) { const link = addText(card, 'a', 'profile-source-link', 'Consultar matéria oficial ↗'); link.href = item.official_url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        voteBox.appendChild(card);
        if (vote.source_id) sourceIds.add(vote.source_id);
      });
    }

    const { data: commissionLinks, error: commissionLinksError } = await supabase
      .from('council_commission_members')
      .select('commission_id, role, start_date, end_date, source_id')
      .eq('council_member_id', member.id)
      .eq('is_published', true);
    if (commissionLinksError) throw commissionLinksError;
    const commissionBox = document.querySelector('#profile-commissions');
    commissionBox.replaceChildren();
    if (!commissionLinks?.length) {
      addText(commissionBox, 'p', 'profile-empty', 'Nenhuma participação em comissão publicada no Radar.');
    } else {
      const ids = commissionLinks.map(link => link.commission_id);
      const { data: commissions, error: commissionsError } = await supabase.from('council_commissions').select('id, name, acronym, legislature, is_published').in('id', ids).eq('is_published', true);
      if (commissionsError) throw commissionsError;
      const commissionMap = new Map((commissions || []).map(c => [c.id, c]));
      commissionLinks.forEach(link => {
        const commission = commissionMap.get(link.commission_id);
        if (!commission) return;
        const card = document.createElement('article'); card.className = 'profile-record';
        addText(card, 'h3', '', commission.name);
        addText(card, 'p', 'profile-record-meta', [commission.acronym, link.role, commission.legislature, link.start_date ? formatDate(link.start_date) : ''].filter(Boolean).join(' · '));
        commissionBox.appendChild(card);
        if (link.source_id) sourceIds.add(link.source_id);
      });
    }

    const sourcesBox = document.querySelector('#profile-sources');
    sourcesBox.replaceChildren();
    if (sourceIds.size) {
      const { data: sources, error: sourcesError } = await supabase.from('sources').select('id, name, source_url').in('id', [...sourceIds]).eq('is_published', true);
      if (sourcesError) throw sourcesError;
      (sources || []).forEach(source => {
        const link = addText(sourcesBox, 'a', 'profile-source-link', source.name + ' ↗');
        link.href = source.source_url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      });
    }
    if (!sourcesBox.children.length) addText(sourcesBox, 'p', 'profile-empty', 'As fontes específicas deste perfil ainda não foram vinculadas.');
    content.hidden = false;
    state.hidden = true;
  } catch (error) {
    console.error('Erro ao carregar perfil parlamentar:', error);
    state.textContent = 'Não foi possível carregar este perfil. Tente novamente mais tarde.';
  }
}
initProfile();
