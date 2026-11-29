(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = ts => ts ? new Date(ts).toLocaleString('fr-FR') : '—';
const api = async (u, method = 'GET', body) => {
 const r = await fetch(u, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
 if (r.status === 401) { location.href = '/login.html'; throw new Error('Session expirée'); }
 const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Erreur'); return d;
};
const st = document.createElement('style');
st.textContent = `.view[hidden],#v-map[hidden]{display:none}.tbl{width:100%;border-collapse:collapse;fontsize:12px}.tbl th{text-align:left;color:var(--muted);font-weight:700;padding:10px 14px;border-bottom:1px solid var(--line)}.tbl td{padding:10px 14px;border-bottom:1px solid #edf0ec}
.badge{font-size:10px;font-weight:800;padding:4px 8px;border-radius:6px;white-space:nowrap}.bNORMAL{background:#e5f3e9;color:#5fd58b}.b-VIGILANCE{background:#fff3d8;color:#94600c}.bALERTE{background:#ffe6d3;color:#a8501a}.b-DANGER{background:#fde8e6;color:#ff8083}
.frm{display:flex;gap:12px;flex-wrap:wrap;align-items:end;padding:15px 17px}.frm label{font-size:11px;color:var(-muted);display:grid;gap:5px;font-weight:700}
.frm input,.frm select,.tbl select{padding:9px 10px;border:1px solid var(--line);borderradius:8px;font:inherit;font-size:12px;background:#fff;color:var(--ink)}
.pad{padding:15px 17px}.sm{padding:6px 9px!important}.danger{background:#fde8e6!important;color:#ff8083!important}.gap{margin-top:15px}.scroll{overflowx:auto}.msg{font-size:11px;padding:0 17px 14px;min-height:18px}
.kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:15px 17px}.kv div{background:#f5f8f4;border-radius:8px;padding:10px}.kv small{display:block;color:var(--muted);fontsize:9px;margin-bottom:5px}.kv b{font-size:13px}`;
document.head.appendChild(st);

let me, cfg = { t_warn: 35, t_danger: 38, h_min: 25 }, last = null, lastRecv = 0, prevLevel = null;
window.FGdemo = false;
const COL = { NORMAL: 0x3bc878, VIGILANCE: 0xe2ad36, ALERTE: 0xf08b43, DANGER: 0xd84b4b, OFF: 0x8a948d };
const TITLE = { NORMAL: ['Mesures normales', '✓'], VIGILANCE: ['Niveau de vigilance', '!'], ALERTE: ['Détection d\'alerte', '⚠'], DANGER: ['Alerte incendie', '⚠'] };
const can = () => me && me.role !== 'observateur';

function addEvent(title, desc, icon) {
 const box = $('#events'), el = document.createElement('div'); el.className = 'event';
 el.innerHTML = `<div class="event-icon">${icon}</div><div><b>${esc(title)}</b><small>${esc(desc)}</small></div> <time>${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</time>`;
 box.prepend(el); while (box.children.length > 4) box.lastChild.remove();
}
function apply(d) {
 if (window.FGdemo || !d) return;
 const stale = Date.now() - lastRecv > 15000;
 const t = d.t, h = d.h;
 $('#temp').textContent = t.toFixed(1) + ' °C'; $('#hum').textContent = Math.round(h) + ' %';
 $('#flame').textContent = d.flame ? 'Détectée' : 'Aucune';
 $('#tempNote').textContent = t >= cfg.t_danger ? 'Température critique' : t >= cfg.t_warn ? 'Température élevée' : 'Valeur normale';
 $('#humNote').textContent = h <= cfg.h_min ? 'Humidité faible' : 'Conditions favorables';
 $('#flameNote').textContent = d.flame ? 'Signal de flamme détecté' : d.pir ? 'Présence détectée (PIR)' : 'Aucun signal de flamme';
 const pct = Math.max(0, Math.min(100, Math.round(2 * (d.rssi + 100))));
 $('#signalBar').style.width = pct + '%'; $('#signalText').textContent = pct + ' % (' + d.rssi + ' dBm)';
 $('#packetState').textContent = 'Reçu · ' + new Date(lastRecv).toLocaleTimeString('fr-FR');
 const lv = d.level;
 $('#nodeStatus').textContent = lv === 'NORMAL' ? 'EN LIGNE' : lv === 'DANGER' ? 'ALERTE' : 'SURVEILLANCE';
 if (window.FGscene) { FGscene.setData(d); FGscene.setLevel(lv); }
 if (lv !== prevLevel) { addEvent(TITLE[lv][0], $('#flameNote').textContent, TITLE[lv][1]); prevLevel = lv; }
}
function tick() {
 const demo = window.FGdemo; $('#liveTag').textContent = demo ? '● MODE DÉMO' : '● EN DIRECT';
 if (demo) return;
 const off = !last || Date.now() - lastRecv > 15000;
 $('#link').textContent = off ? 'Hors ligne' : 'Active';
 if (off) { $('#nodeStatus').textContent = 'HORS LIGNE'; window.FGscene && FGscene.setLevel('OFF'); }
}
function connect() {
 const es = new EventSource('/api/stream');
 es.onmessage = e => { const d = JSON.parse(e.data); last = d; lastRecv = Date.now() - (d.age || 0); apply(d); tick(); };
}
setInterval(tick, 2000);

// ---------- Pages ----------
const head = (eyebrow, h1, pill = '') => `<header><div><div class="eyebrow">${eyebrow}</div><h1>${h1}</h1> </div>${pill}</header>`;
const card = (title, sub, body) => `<div class="card"><div class="card-head"><div><h2>${title}</h2><p>${sub}</p> </div></div>${body}</div>`;
const badge = l => `<span class="badge b-${esc(l)}">${esc(l)}</span>`;
const R = {};
R.nodes = async el => {
 const [nodes, sys] = await Promise.all([api('/api/nodes'), api('/api/system').catch(() => ({}))]);
 const row = n => { const on = n.age != null && n.age < 15000 || (n.name === (last && last.node) && Date.now() - lastRecv < 15000);
   return `<tr><td><b>${esc(n.name)}</b></td><td>ESP32 · DHT11 · KY-026 · HC-SR505 · Buzzer</td><td><span class="badge ${on ? 'b-NORMAL' : 'b-DANGER'}">${on ? 'EN LIGNE' : 'HORS LIGNE'}</span></td><td>${fmt(n.last_seen)} </td></tr>`; };
 el.innerHTML = head('Surveillance / Équipements', 'Équipements') +
   card('Nœuds de surveillance', 'Un nœud est en ligne s\'il a transmis dans les 15 dernières secondes', `<div class="scroll"><table class="tbl"><tr><th>Nom</th><th>Composants</th><th>État</th><th>Dernière mesure</th> </tr>${nodes.map(row).join('')}</table></div>`) +
   `<div class="card gap"><div class="card-head"><div><h2>Passerelle Raspberry Pi</h2><p>Serveur ForestGuard</p> </div></div><div class="kv"><div><small>Mesures enregistrées</small><b>${sys.db ?? '—'}</b></div><div> <small>Température CPU</small><b>${sys.cpuTemp != null ? sys.cpuTemp.toFixed(1) + ' °C' : '—'}</b></div><div> <small>En ligne depuis</small><b>${sys.uptime ? Math.floor(sys.uptime / 3600) + ' h ' + Math.floor(sys.uptime % 3600 / 60) + ' min' : '—'}</b></div></div></div>`;
};
R.history = async el => {
 el.innerHTML = head('Surveillance / Historique', 'Historique des mesures') +
   `<div class="card"><div class="card-head"><div><h2>Température et humidité</h2><p>Rouge : température (°C) · Bleu : humidité (%)</p></div><div class="control-buttons" id="rng"><button class="mode" data-h="1">1 h</button> <button class="mode active" data-h="24">24 h</button><button class="mode" data-h="168">7 jours</button><button class="action secondary sm" id="csv">Exporter CSV</button></div></div><div class="pad"><canvas id="cv" width="1000" height="340" style="width:100%;height:auto;max-height:340px"></canvas></div></div>`;
 let rows = [];
 const load = async h => { rows = await api('/api/history?hours=' + h); draw(); };
 const draw = () => {
   const cv = $('#cv'), x = cv.getContext('2d'), W = cv.width, H = cv.height, p = 38; x.clearRect(0, 0, W, H);
   x.font = '12px sans-serif'; x.fillStyle = '#8FA89A'; x.strokeStyle = 'rgba(255,255,255,.1)';
   for (let v = 0; v <= 100; v += 25) { const y = H - p - v / 100 * (H - 2 * p); x.beginPath(); x.moveTo(p, y); x.lineTo(W - 10, y); x.stroke(); x.fillText(v, 8, y + 4); }
   if (rows.length < 2) { x.fillText('Pas assez de mesures sur cette période.', p + 10, H / 2); return; }
   const t0 = rows[0].ts, t1 = rows[rows.length - 1].ts, step = Math.ceil(rows.length / 1500);
   const X = ts => p + (ts - t0) / (t1 - t0 || 1) * (W - p - 10), Y = v => H - p - Math.max(0, Math.min(100, v)) /
   [['temp', '#E5383B'], ['hum', '#4aa3df']].forEach(([k, c]) => { x.strokeStyle = c; x.lineWidth = 2; x.beginPath();
     rows.forEach((r, i) => { if (i % step) return; i ? x.lineTo(X(r.ts), Y(r[k])) : x.moveTo(X(r.ts), Y(r[k])); }); x.stroke(); });
   x.fillStyle = '#8FA89A'; x.fillText(new Date(t0).toLocaleString('fr-FR'), p, H - 12); const e = new Date(t1).toLocaleString('fr-FR'); x.fillText(e, W - 10 - x.measureText(e).width, H - 12);
 };
 $('#rng').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; $$('#rng .mode').forEach(m => m.classList.toggle('active', m === b)); load(b.dataset.h); };
 $('#csv').onclick = () => { const csv = 'date,temperature,humidite,flamme,pir,niveau\n' + rows.map(r => [new Date(r.ts).toISOString(), r.temp, r.hum, r.flame, r.pir, r.level].join(',')).join('\n');
   const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'forestguard-mesures.csv'; a.click(); };
 load(24);
};
R.alerts = async el => {
 const rows = await api('/api/alerts');
 el.innerHTML = head('Surveillance / Alertes', 'Alertes') + card('Dernières alertes', 'Les 100 plus récentes', rows.length ?
   `<div class="scroll"><table class="tbl"><tr><th>Date</th><th>Niveau</th><th>Statut</th><th>Acquittée par</th> <th></th></tr>${rows.map(a => `<tr><td>${fmt(a.ts)}</td><td>${badge(a.level)}</td><td>${esc(a.status)}</td> <td>${esc(a.ack_by || '—')}</td><td>${a.status === 'nouvelle' && can() ? `<button class="action secondary sm" dataack="${a.id}">Acquitter</button>` : ''}</td></tr>`).join('')}</table></div>` :
   '<div class="pad">Aucune alerte enregistrée. Le système fonctionne normalement.</div>');
 el.onclick = async e => { const b = e.target.closest('[data-ack]'); if (b) { await api(`/api/alerts/${b.dataset.ack}/ack`, 'POST'); R.alerts(el); } };
};
R.users = async el => {
 const us = await api('/api/users');
 el.innerHTML = head('Administration / Utilisateurs', 'Utilisateurs') +
   `<div class="card"><div class="card-head"><div><h2>Nouvel utilisateur</h2><p>Mot de passe : 8 caractères minimum</p></div></div><div class="frm"><label>Identifiant<input id="nu"></label><label>Mot de passe<input id="np" type="password" autocomplete="new-password"></label><label>Rôle<select id="nr"><option value="observateur">Observateur</option><option value="operateur">Opérateur</option><option value="admin">Admin</option></select></label><button class="action" id="add">Créer</button></div><div class="msg" id="um"></div></div>` +
   `<div class="card gap"><div class="card-head"><div><h2>Comptes</h2><p>${us.length} utilisateur(s)</p></div></div><div class="scroll"><table class="tbl"><tr><th>Identifiant</th><th>Rôle</th><th>Actif</th><th>Dernière connexion</th><th></th></tr>${us.map(u => `<tr><td><b>${esc(u.username)}</b></td><td><select data-role="${u.id}">${['admin', 'operateur', 'observateur'].map(r => `<option ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select></td><td><button class="action secondary sm" data-act="${u.id}" data-v="${u.active ? 0 : 1}">${u.active ? 'Désactiver' : 'Activer'}</button></td><td>${fmt(u.last_login)}</td><td><button class="action secondary sm" data-pw="${u.id}">Mot de passe</button> <button class="action danger sm" data-del="${u.id}">Supprimer</button></td></tr>`).join('')}</table></div></div>`;
   const msg = (t, ok) => { $('#um').textContent = t; $('#um').style.color = ok ? '#5fd58b' : '#ff8083'; };
   const run = async f => { try { await f(); R.users(el); } catch (e) { msg(e.message); } };
   $('#add').onclick = () => run(() => api('/api/users', 'POST', { username: $('#nu').value, password: $('#np').value, role: $('#nr').value }));
   el.onchange = e => { const s = e.target.closest('[data-role]'); if (s) run(() => api('/api/users/' + s.dataset.role, 'PATCH', { role: s.value })); };
   el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
     if (b.dataset.act) run(() => api('/api/users/' + b.dataset.act, 'PATCH', { active: b.dataset.v === '1' }));
     if (b.dataset.pw) { const p = prompt('Nouveau mot de passe (8 caractères min) :'); if (p) run(() => api('/api/users/' + b.dataset.pw, 'PATCH', { password: p })); }
     if (b.dataset.del && confirm('Supprimer cet utilisateur ?')) run(() => api('/api/users/' + b.dataset.del, 'DELETE')); };
};
R.audit = async el => {
   const rows = await api('/api/audit');
   el.innerHTML = head('Administration / Journal', 'Journal d\'audit') + card('Actions récentes', 'Connexions, modifications et commandes (200 dernières)', `<div class="scroll"><table class="tbl"><tr><th>Date</th> <th>Utilisateur</th><th>Action</th><th>Détails</th></tr>${rows.map(r => `<tr><td>${fmt(r.ts)}</td> <td>${esc(r.user)}</td><td>${esc(r.action)}</td><td>${esc(r.details)}</td></tr>`).join('')}</table></div>`);
};
R.settings = async el => {
   cfg = await api('/api/settings'); const ad = me.role === 'admin', dis = ad ? '' : 'disabled';
   el.innerHTML = head('Système / Paramètres', 'Paramètres') +
     `<div class="card"><div class="card-head"><div><h2>Seuils d'alerte</h2><p>${ad ? 'Appliqués immédiatement au calcul des niveaux' : 'Modifiables par un administrateur'}</p></div></div><div class="frm"><label>Vigilance dès (°C)<input id="s1" type="number" step="0.5" value="${cfg.t_warn}" ${dis}></label><label>Danger dès (°C)<input id="s2" type="number" step="0.5" value="${cfg.t_danger}" ${dis}></label><label>Humidité minimale (%)<input id="s3" type="number" value="${cfg.h_min}" ${dis}></label>${ad ? '<button class="action" id="ss">Enregistrer</button>' : ''}</div><div class="msg" id="sm"></div></div>` +
     `<div class="card gap"><div class="card-head"><div><h2>Mon mot de passe</h2><p>Connecté en tant que ${esc(me.username)} (${esc(me.role)})</p></div></div><div class="frm"><label>Ancien<input id="p0" type="password" autocomplete="current-password"></label><label>Nouveau<input id="p1" type="password" autocomplete="new-password"> </label><button class="action" id="pc">Changer</button></div><div class="msg" id="pm"></div></div>`;
   const m = (id, t, ok) => { $(id).textContent = t; $(id).style.color = ok ? '#5fd58b' : '#ff8083'; };
   if (ad) $('#ss').onclick = async () => { try { cfg = await api('/api/settings', 'PUT', { t_warn: $('#s1').value, t_danger: $('#s2').value, h_min: $('#s3').value }); m('#sm', 'Seuils enregistrés.', 1); } catch (e) { m('#sm', e.message); } };
   $('#pc').onclick = async () => { try { await api('/api/me/password', 'POST', { old: $('#p0').value, neu: $('#p1').value }); m('#pm', 'Mot de passe modifié.', 1); $('#p0').value = $('#p1').value = ''; } catch (e) { m('#pm', e.message); } };
};
R.about = async el => {
   const s = await api('/api/system').catch(() => ({}));
   el.innerHTML = head('Système / À propos', 'À propos du projet') + card('ForestGuard v1.1', 'Prototype pédagogique de détection d\'incendie de forêt',
     `<div class="kv"><div><small>Nœud</small><b>ESP32 + DHT11, KY-026, HC-SR505, buzzer</b></div><div> <small>Passerelle</small><b>Raspberry Pi · Node.js ${esc(s.node || '')}</b></div><div><small>Liaison</small><b>WiFi · HTTP</b></div><div><small>Mémoire libre</small><b>${s.memFree ? Math.round(s.memFree / 1048576) + ' / ' + Math.round(s.memTotal / 1048576) + ' Mo' : '—'}</b></div><div><small>Charge CPU</small><b>${s.load != null ? s.load.toFixed(2) : '—'}</b></div></div><div class="pad" style="font-size:12px;color:var(--muted)">Niveaux : NORMAL · VIGILANCE (température élevée ou air sec) · ALERTE (flamme ou présence) · DANGER (flamme + température critique). </div>`);
};

function show(p) {
 const v = p === 'map' ? 'home' : p;
 $$('.nav-item[data-page]').forEach(b => b.classList.toggle('selected', b.dataset.page === p));
 $$('.view').forEach(e => e.hidden = e.id !== 'v-' + v);
 if (p === 'map') $('.map-wrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
 else if (R[p]) { const el = $('#v-' + p); el.innerHTML = '<div class="pad">Chargement…</div>'; R[p](el).catch(e => el.innerHTML = `<div class="pad" style="color:#ff8083">${esc(e.message)}</div>`); }
}
$$('.nav-item[data-page]').forEach(b => b.addEventListener('click', () => show(b.dataset.page)));
$('#logout').onclick = async () => { await api('/api/logout', 'POST'); location.href = '/login.html'; };
$('#src').onclick = () => { window.FGdemo = false; window.FG && window.FG.setAuto(false); prevLevel = null; apply(last); tick(); };
$('#buzzer').onclick = async () => {
 const b = $('#buzzer'); try { await api('/api/command', 'POST', { buzzer: true }); b.textContent = 'Commande envoyée'; addEvent('Test du buzzer', 'Commande envoyée à l\'ESP32', ' '); }
 catch (e) { b.textContent = e.message; } setTimeout(() => b.textContent = 'Tester le buzzer', 2000);
};
(async () => {
  const d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); $('#date').textContent = d.charAt(0).toUpperCase() + d.slice(1);
  me = await api('/api/me'); $('#who').textContent = me.username + ' · ' + me.role;
  if (me.role !== 'admin') $$('[data-admin]').forEach(e => e.remove());
  try { cfg = await api('/api/settings'); } catch {}
  connect();
})();
})();
