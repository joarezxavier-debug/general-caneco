// Link de espectador. Quem marca publica o placar cifrado e assinado em um serviço público de mensagens (ntfy);
// quem assiste só lê. O link leva a chave para decifrar, nunca a chave que assina: espectador não consegue publicar.
// O endereço do tópico é a impressão digital da chave pública, então uma assinatura de outra pessoa é recusada.

import { houses } from './game.js';

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const SERVER = local ? 'http://localhost:2586' : 'https://ntfy.sh';
const SIGN = { name: 'ECDSA', namedCurve: 'P-256' };
const HASH = { name: 'ECDSA', hash: 'SHA-256' };
const RULES = ['seguida', 'full', 'quadra', 'quina', 'general', 'mao'];

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const fingerprint = async (pub) => b64((await crypto.subtle.digest('SHA-256', pub)).slice(0, 16));
const topicOf = (id) => `general-${id}`;

/* ---------- formato enxuto da partida ---------- */
/** Fotos não saem do aparelho: `drawing` troca cada personagem por um desenho. */
export function pack(game, drawing) {
  if (!game) return null;
  const list = houses(game.rules);
  return {
    r: [...RULES.map((k) => game.rules[k]), Number(game.rules.maoVence), Number(game.rules.duplo)],
    p: game.players.map((p) => [p.name, drawing(p, game), Number(p.out), list.map((h) => p.scores[h] ?? null)]),
    t: game.turn, e: Number(game.ended), w: game.players.findIndex((p) => p.id === game.maoWinner),
  };
}

const int = (v) => { if (!Number.isInteger(v) || Math.abs(v) > 9999) throw new Error('Dado inválido'); return v; };
/** O link pode vir de qualquer pessoa: confere cada campo antes de ir para a tela. */
export function unpack(d) {
  if (d === null) return null;
  const rules = Object.fromEntries(RULES.map((k, i) => [k, int(d.r[i])]));
  rules.maoVence = d.r[6] === 1; rules.duplo = d.r[7] === 1;
  const list = houses(rules);
  if (d.p.length < 2 || d.p.length > 8) throw new Error('Dado inválido');
  const players = d.p.map(([name, monster, out, scores], i) => ({
    id: `v${i}`, name: String(name).slice(0, 12), monster: int(monster), out: out === 1,
    scores: Object.fromEntries(list.map((h, n) => [h, scores[n]]).filter(([, v]) => v !== null).map(([h, v]) => [h, int(v)])),
  }));
  if (!players[int(d.t)]) throw new Error('Dado inválido');
  return { rules, players, turn: d.t, ended: d.e === 1, maoWinner: players[int(d.w)]?.id ?? null, history: [] };
}

/* ---------- quem marca ---------- */
export async function newShare() {
  const pair = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('raw', pair.publicKey);
  return { id: await fingerprint(pub), pub: b64(pub), jwk: await crypto.subtle.exportKey('jwk', pair.privateKey), key: b64(crypto.getRandomValues(new Uint8Array(16))) };
}

export const linkOf = (share) => `${location.origin}${location.pathname}#ver=${share.id}${share.key}`;

export async function seal(share, data, seq) {
  const key = await crypto.subtle.importKey('raw', unb64(share.key), 'AES-GCM', false, ['encrypt']);
  const signer = await crypto.subtle.importKey('jwk', share.jwk, SIGN, false, ['sign']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify({ seq, data }))));
  const box = new Uint8Array([...iv, ...body]);
  return `${share.pub}.${b64(await crypto.subtle.sign(HASH, signer, box))}.${b64(box)}`;
}

/** Devolve { seq, data } ou lança erro se não veio de quem criou o link. */
export async function unseal(id, key, text) {
  const [pub, sig, body] = text.split('.');
  const raw = unb64(pub); const box = unb64(body);
  if (await fingerprint(raw) !== id) throw new Error('Outra origem');
  const verifier = await crypto.subtle.importKey('raw', raw, SIGN, false, ['verify']);
  if (!await crypto.subtle.verify(HASH, verifier, unb64(sig), box)) throw new Error('Assinatura inválida');
  const aes = await crypto.subtle.importKey('raw', unb64(key), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.slice(0, 12) }, aes, box.slice(12))));
}

/** Envia sempre o estado mais novo, junta marcações rápidas e tenta de novo se a rede cair. */
export function publisher(onStatus) {
  let share = null; let data; let sent; let timer = null; let busy = false; let wait = 3000;
  const plan = (ms) => { clearTimeout(timer); timer = setTimeout(send, ms); };
  async function send() {
    if (!share || busy || JSON.stringify(data) === sent) return;
    busy = true;
    const now = JSON.stringify(data); const to = share;
    try {
      const r = await fetch(`${SERVER}/${topicOf(to.id)}`, { method: 'POST', body: await seal(to, data, Date.now()), signal: AbortSignal.timeout?.(10000) });
      if (!r.ok) throw Object.assign(new Error('Recusado'), { limit: r.status === 429 });
      if (to === share) { sent = now; wait = 3000; onStatus('ok'); }
    } catch (e) {
      onStatus(e.limit ? 'limit' : 'offline');
      wait = Math.min(wait * 2, 60000);
      busy = false; plan(wait);
      return;
    }
    busy = false;
    if (JSON.stringify(data) !== sent) plan(300);
  }
  addEventListener('online', () => plan(300));
  return {
    start(next) { share = next; sent = undefined; plan(0); },
    update(next) { data = next; if (share && JSON.stringify(data) !== sent) plan(900); },
    stop() { share = null; clearTimeout(timer); },
  };
}

/* ---------- quem assiste ---------- */
export function parseLink(hash) {
  const m = /^#ver=([\w-]{22})([\w-]{22})$/.exec(hash);
  return m && { id: m[1], key: m[2] };
}

export function watch({ id, key }, onGame, onStatus) {
  let last = 0; let source; let seen;
  const connect = () => {
    source?.close();
    source = new EventSource(`${SERVER}/${topicOf(id)}/sse?since=latest`);
    source.onopen = () => onStatus('ok');
    source.onerror = () => { onStatus('offline'); if (source.readyState === 2) { clearTimeout(seen); seen = setTimeout(connect, 5000); } };
    source.onmessage = async (e) => {
      try {
        const { seq, data } = await unseal(id, key, JSON.parse(e.data).message);
        if (!(seq > last)) return; // mensagem antiga reenviada
        const game = unpack(data);
        last = seq;
        onGame(game);
      } catch { /* mensagem que não é de quem criou o link */ }
    };
  };
  connect();
  // O celular derruba a conexão com a tela apagada: ao voltar, busca o placar atual.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) connect(); });
  addEventListener('online', connect);
}
