import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const client = createClient(
  'https://ookfvlkdcblftmmbohhg.supabase.co',
  'sb_publishable_rpr8RbqhzM7R0t9EtaUA7Q__4GyJlPJ'
);
const votes = new Map();
const ownVotes = new Map();
const number = new Intl.NumberFormat('no-NO');
const posts = [...document.querySelectorAll('.discover-post')];
const voteStatus = document.createElement('p');
voteStatus.className = 'community-status';
voteStatus.setAttribute('role', 'status');
document.querySelector('.discover-tools')?.after(voteStatus);

function explain(error) {
  console.error('Fellesfunksjoner:', error);
  return 'Felles opptelling er midlertidig utilgjengelig. Prøv igjen senere.';
}
async function identity() {
  const { data: sessionData } = await client.auth.getSession();
  if (sessionData.session?.user) return sessionData.session.user;
  const { data, error } = await client.auth.signInAnonymously();
  if (error) throw error;
  return data.user;
}
function renderVote(post) {
  const id = post.id;
  const counts = votes.get(id) || { up: 0, down: 0 };
  const selected = ownVotes.get(id) || 0;
  post.dataset.likeScore = String(counts.up - counts.down);
  post.dataset.ownVote = String(selected);
  const up = post.querySelector('[data-vote="1"]');
  const down = post.querySelector('[data-vote="-1"]');
  if (!up || !down) return;
  up.textContent = '👍 ' + number.format(counts.up);
  down.textContent = '👎 ' + number.format(counts.down);
  up.setAttribute('aria-pressed', String(selected === 1));
  down.setAttribute('aria-pressed', String(selected === -1));
  up.title = selected === 1 ? 'Fjern tommel opp' : 'Gi tommel opp';
  down.title = selected === -1 ? 'Fjern tommel ned' : 'Gi tommel ned';
}
async function refreshVotes() {
  const { data, error } = await client.from('discovery_vote_totals').select('post_id,up_count,down_count');
  if (error) throw error;
  votes.clear();
  data.forEach(row => votes.set(row.post_id, { up: Number(row.up_count), down: Number(row.down_count) }));
  posts.forEach(renderVote);
  const sort = document.getElementById('discover-sort');
  if (['likes', 'least-liked', 'unrated'].includes(sort?.value)) sort.dispatchEvent(new Event('change'));
}
async function loadOwnVotes() {
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session?.user) return;
  const { data, error } = await client.from('discovery_votes').select('post_id,value')
    .eq('user_id', sessionData.session.user.id);
  if (error) throw error;
  data.forEach(row => ownVotes.set(row.post_id, row.value));
  posts.forEach(renderVote);
  if (document.getElementById('discover-sort')?.value === 'unrated') {
    document.getElementById('discover-sort').dispatchEvent(new Event('change'));
  }
}
async function chooseVote(post, value) {
  const buttons = [...post.querySelectorAll('[data-vote]')];
  buttons.forEach(button => button.disabled = true);
  voteStatus.textContent = '';
  try {
    const user = await identity();
    const previous = ownVotes.get(post.id) || 0;
    if (previous === value) {
      const { error } = await client.from('discovery_votes').delete()
        .eq('post_id', post.id).eq('user_id', user.id);
      if (error) throw error;
      ownVotes.delete(post.id);
    } else {
      const { error } = await client.from('discovery_votes').upsert({
        post_id: post.id, user_id: user.id, value
      }, { onConflict: 'post_id,user_id' });
      if (error) throw error;
      ownVotes.set(post.id, value);
    }
    await refreshVotes();
  } catch (error) {
    voteStatus.textContent = explain(error);
  } finally {
    buttons.forEach(button => button.disabled = false);
    renderVote(post);
  }
}
posts.forEach(post => {
  const row = document.createElement('div');
  row.className = 'discovery-votes';
  row.setAttribute('aria-label', 'Stem på dette innlegget');
  for (const value of [1, -1]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.vote = String(value);
    button.addEventListener('click', () => chooseVote(post, value));
    row.append(button);
  }
  post.querySelector('.discover-tags')?.after(row);
  renderVote(post);
});

const boards = {
  'tower-defense': { frame: document.querySelector('#tower-defense iframe'), title: 'Felles toppliste · Tower Defense' },
  fiskespill: { frame: document.querySelector('#fiskespill iframe'), title: 'Felles toppliste · Fiskespillet' }
};
const labels = { easy: 'Lett', normal: 'Normal', hard: 'Vanskelig', standard: 'Alle' };
const boardModes = { 'tower-defense': 'normal', fiskespill: 'reputation' };
async function renderBoard(game) {
  const board = boards[game];
  if (!board?.list) return;
  board.list.textContent = 'Henter toppliste …';
  try {
    const { data, error } = await client.from('community_game_leaderboard')
      .select('player_name,score,created_at')
      .eq('game_id', game).eq('mode', boardModes[game])
      .order('score', { ascending: false }).order('created_at', { ascending: true }).limit(10);
    if (error) throw error;
    board.list.replaceChildren();
    if (!data.length) {
      board.list.textContent = 'Ingen poeng ennå. Bli den første!';
      return;
    }
    const list = document.createElement('ol');
    for (const entry of data) {
      const item = document.createElement('li');
      const name = document.createElement('span');
      const score = document.createElement('strong');
      name.textContent = entry.player_name;
      score.textContent = number.format(entry.score) + (game === 'tower-defense' ? ' bølge' : boardModes[game]==='reputation'?' i rykte':' kr');
      item.append(name, score);
      list.append(item);
    }
    board.list.append(list);
  } catch (error) {
    board.list.textContent = explain(error);
  }
}
async function submitScore(game, payload) {
  const board = boards[game];
  const score = Math.round(Number(payload.score));
  const name = String(payload.name || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  const mode = game === 'tower-defense' && ['easy', 'normal', 'hard'].includes(payload.mode)
    ? payload.mode : game==='fiskespill'&&payload.mode==='reputation'?'reputation':'standard';
  if (!name || !Number.isSafeInteger(score) || score < 1 ||
      (game === 'tower-defense' && score > 1000) ||
      (game === 'fiskespill' && score > (mode==='reputation'?100:1000000))) {
    board.status.textContent = 'Skriv inn et navn og oppnå et gyldig resultat først.';
    return;
  }
  board.status.textContent = 'Lagrer resultatet …';
  try {
    const user = await identity();
    const { data: existing, error: readError } = await client.from('game_scores')
      .select('score').eq('game_id', game).eq('mode', mode).eq('user_id', user.id).maybeSingle();
    if (readError) throw readError;
    if (existing && existing.score >= score) {
      board.status.textContent = 'Din tidligere rekord er fortsatt høyere.';
      return;
    }
    const { error } = await client.from('game_scores').upsert({
      game_id: game, mode, user_id: user.id, player_name: name, score
    }, { onConflict: 'game_id,mode,user_id' });
    if (error) throw error;
    board.status.textContent = 'Rekorden er lagt på den felles topplisten!';
    if (boardModes[game] === mode) await renderBoard(game);
  } catch (error) {
    board.status.textContent = explain(error);
  }
}
for (const [game, board] of Object.entries(boards)) {
  const host = document.getElementById(game);
  if (!host) continue;
  const panel = document.createElement('div');
  panel.className = 'community-board';
  const heading = document.createElement('h3');
  heading.textContent = board.title;
  panel.append(heading);
  if (game === 'tower-defense') {
    const note = document.createElement('p');
    note.textContent = 'Lagre resultatet i spillet når runden er over, så sendes det hit. Én beste runde per spiller og vanskelighetsgrad.';
    panel.append(note);
    const mode = document.createElement('select');
    mode.setAttribute('aria-label', 'Vanskelighetsgrad for topplisten');
    for (const key of ['easy', 'normal', 'hard']) mode.add(new Option(labels[key], key));
    mode.value = 'normal';
    mode.addEventListener('change', () => { boardModes[game] = mode.value; renderBoard(game); });
    panel.append(mode);
  } else {
    const note = document.createElement('p');
    note.textContent = 'Del høyeste oppnådde rykte eller beste dagsomsetning. Utviklermodus teller ikke.';
    const metric=document.createElement('select');metric.setAttribute('aria-label','Rekordtype for fiskespillet');metric.add(new Option('Høyeste rykte','reputation'));metric.add(new Option('Beste dagsomsetning','standard'));metric.value='reputation';metric.addEventListener('change',()=>{boardModes[game]=metric.value;renderBoard(game);});panel.append(metric);
    const field = document.createElement('input');
    field.type = 'text'; field.maxLength = 20; field.placeholder = 'Navn på topplisten';
    field.setAttribute('aria-label', 'Navn på topplisten');
    field.value = localStorage.getItem('communityPlayerName') || '';
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = 'Del min rekord';
    button.addEventListener('click', () => {
      const name = field.value.trim();
      if (!name) { board.status.textContent = 'Skriv inn et navn først.'; return; }
      localStorage.setItem('communityPlayerName', name);
      if (board.frame?.dataset.loaded !== 'true') {
        board.status.textContent = 'Åpne fiskespillet først.';
        return;
      }
      board.status.textContent = 'Henter resultat fra spillet …';
      board.frame.contentWindow.postMessage({ type: 'community-request-fish-score', name, mode:boardModes[game] }, location.origin);
    });
    panel.append(note, field, button);
  }
  board.list = document.createElement('div');
  board.list.className = 'community-board-list';
  board.status = document.createElement('p');
  board.status.className = 'community-status';
  board.status.setAttribute('role', 'status');
  panel.append(board.list, board.status);
  host.append(panel);
  renderBoard(game);
}
window.addEventListener('message', event => {
  if (event.origin !== location.origin) return;
  const game = Object.keys(boards).find(key => event.source === boards[key].frame?.contentWindow);
  if (!game) return;
  if (game === 'tower-defense' && event.data?.type === 'community-tower-score') {
    submitScore(game, { score: event.data.wave, name: event.data.name, mode: event.data.difficulty });
  }
  if (game === 'fiskespill' && event.data?.type === 'community-fish-score') {
    if (event.data.devMode) {
      boards[game].status.textContent = 'Utviklermodus teller ikke på felles toppliste.';
      return;
    }
    submitScore(game, { score: event.data.score, name: event.data.name,mode:event.data.mode });
  }
});
refreshVotes().then(loadOwnVotes).catch(error => { voteStatus.textContent = explain(error); });
