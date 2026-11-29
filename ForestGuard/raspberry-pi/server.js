'use strict';
const express = require('express'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const Database = require('better-sqlite3'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser'), rateLimit = require('express-rate-limit'), helmet = require('helmet');

 const PORT = process.env.PORT || 3000;
 const T_WARN = +process.env.T_WARN || 35, T_DANGER = +process.env.T_DANGER || 38, H_MIN = +process.env.H_MIN || 25;

 // ---------- Base de données ----------
 fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
 const db = new Database(path.join(__dirname, 'data', 'forestguard.db'));
 db.pragma('journal_mode = WAL');
 db.exec(`
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
   role TEXT NOT NULL CHECK(role IN ('admin','operateur','observateur')), active INTEGER DEFAULT 1, created_at INTEGER DEFAULT (strftime('%s','now')*1000), last_login INTEGER);
 CREATE TABLE IF NOT EXISTS nodes(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, api_key TEXT UNIQUE NOT NULL, last_seen INTEGER);
 CREATE TABLE IF NOT EXISTS measurements(id INTEGER PRIMARY KEY, node_id INTEGER, ts INTEGER, temp REAL, hum REAL, flame INTEGER, pir INTEGER, rssi INTEGER, level TEXT);
 CREATE INDEX IF NOT EXISTS idx_m_ts ON measurements(ts);
 CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY, node_id INTEGER, ts INTEGER, level TEXT, status TEXT DEFAULT 'nouvelle', ack_by TEXT, ack_at INTEGER);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, ts INTEGER, user TEXT, action TEXT, details TEXT);
 `);
 const audit = (user, action, details = '') => db.prepare('INSERT INTO audit(ts,user,action,details) VALUES(?,?,?,?)').run(Date.now(), user || '-', action, String(details));

if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
const pw = process.env.ADMIN_PASSWORD || crypto.randomBytes(6).toString('hex');
  db.prepare('INSERT INTO users(username,password_hash,role) VALUES(?,?,?)').run('admin', bcrypt.hashSync(pw, 12), 'admin');
  console.log(`\n>>> Compte admin créé : admin / ${pw} (à changer après la première connexion)\n`);
}
if (!db.prepare('SELECT 1 FROM nodes LIMIT 1').get()) {
  const k = crypto.randomBytes(16).toString('hex');
  db.prepare('INSERT INTO nodes(name,api_key) VALUES(?,?)').run('FG-NODE-01', k);
  console.log(`>>> Clé API de FG-NODE-01 : ${k}\n`);
}
const sf = path.join(__dirname, 'data', '.secret');
if (!fs.existsSync(sf)) fs.writeFileSync(sf, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const SECRET = fs.readFileSync(sf, 'utf8');

// ---------- Logique métier ----------
db.exec('CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT)');
const DEF = { t_warn: T_WARN, t_danger: T_DANGER, h_min: H_MIN };
const cfg = () => { const o = { ...DEF }; db.prepare('SELECT key,value FROM settings').all().forEach(r => o[r.key] = +r.value); return o; };
const levelOf = (t, h, flame, pir) => { const c = cfg();
  return flame && t >= c.t_danger ? 'DANGER' : (flame || pir) ? 'ALERTE' : (t >= c.t_warn || h <= c.h_min) ? 'VIGILANCE' : 'NORMAL'; };
let pending = {};
let last = null; const clients = new Set();

// ---------- App ----------
const app = express();
app.disable('x-powered-by');
app.use(helmet({ hsts: false, contentSecurityPolicy: { useDefaults: false, directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
  styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"] } } }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

const sign = (u, remember) => jwt.sign({ id: u.id, username: u.username, role: u.role }, SECRET, { expiresIn: remember ? '7d' : '12h' });
function auth(req, res, next) {
  try { req.user = jwt.verify(req.cookies.fg, SECRET); next(); }
  catch { return req.originalUrl.startsWith('/api') ? res.status(401).json({ error: 'Non authentifié' }) : res.redirect('/login.html'); }
}
const need = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Accès refusé' });

// --- Ingestion (ESP32) : clé API, sans cookie ---
app.post('/api/ingest', (req, res) => {
const n = db.prepare('SELECT * FROM nodes WHERE api_key=?').get(req.get('x-api-key') || '');
if (!n) return res.status(401).json({ error: 'Clé API invalide' });
const t = Number(req.body.t), h = Number(req.body.h), flame = !!req.body.flame, pir = !!req.body.pir, rssi = Number(req.body.rssi) || 0;
if (!(t > -40 && t < 80 && h >= 0 && h <= 100)) return res.status(422).json({ error: 'Mesure hors plage' });
const level = levelOf(t, h, flame, pir), ts = Date.now();
const prev = db.prepare('SELECT level FROM measurements WHERE node_id=? ORDER BY id DESC LIMIT 1').get(n.id);
db.prepare('INSERT INTO measurements(node_id,ts,temp,hum,flame,pir,rssi,level) VALUES(?,?,?,?,?,?,?,?)').run(n.id, ts, t, h, +flame, +pir, rssi, level);
db.prepare('UPDATE nodes SET last_seen=? WHERE id=?').run(ts, n.id);
if (level !== 'NORMAL' && (!prev || prev.level !== level)) db.prepare('INSERT INTO alerts(node_id,ts,level) VALUES(?,?,?)').run(n.id, ts, level);
last = { node: n.name, ts, t, h, flame, pir, rssi, level };
clients.forEach(c => c.write(`data: ${JSON.stringify(last)}\n\n`));
const cmd = pending; pending = {};
res.json({ ok: true, level, cmd, cfg: cfg() });
});

// --- Authentification ---
app.post('/api/login', rateLimit({ windowMs: 15 * 60e3, max: 10, standardHeaders: true, message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' } }), (req, res) => {
const { username, password, remember } = req.body || {};
const u = db.prepare('SELECT * FROM users WHERE username=? AND active=1').get(String(username || ''));
if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash)) {
  audit(username, 'connexion_echec'); return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
}
db.prepare('UPDATE users SET last_login=? WHERE id=?').run(Date.now(), u.id);
audit(u.username, 'connexion');
res.cookie('fg', sign(u, remember), { httpOnly: true, sameSite: 'strict', maxAge: remember ? 7 * 864e5 : undefined });
res.json({ ok: true, role: u.role });
});
app.post('/api/logout', (req, res) => { res.clearCookie('fg'); res.json({ ok: true }); });
app.get('/api/me', auth, (req, res) => res.json(req.user));

// --- Données (toute personne connectée) ---
app.get('/api/latest', auth, (req, res) => res.json(last && { ...last, age: Date.now() - last.ts }));
app.get('/api/history', auth, (req, res) => {
  const hours = Math.min(+req.query.hours || 24, 24 * 30);
  res.json(db.prepare('SELECT ts,temp,hum,flame,pir,level FROM measurements WHERE ts>? ORDER BY ts').all(Date.now() - hours * 36e5));
});
app.get('/api/stream', auth, (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' }); res.flushHeaders();
  if (last) res.write(`data: ${JSON.stringify({ ...last, age: Date.now() - last.ts })}\n\n`);
  clients.add(res); const hb = setInterval(() => res.write(': ping\n\n'), 25e3);
  req.on('close', () => { clearInterval(hb); clients.delete(res); });
});
app.get('/api/alerts', auth, (req, res) => res.json(db.prepare('SELECT * FROM alerts ORDER BY id DESC LIMIT 100').all()));
app.post('/api/alerts/:id/ack', auth, need('admin', 'operateur'), (req, res) => {
  db.prepare("UPDATE alerts SET status='acquittée',ack_by=?,ack_at=? WHERE id=?").run(req.user.username, Date.now(), req.params.id);
  audit(req.user.username, 'alerte_acquittee', req.params.id); res.json({ ok: true });
});

// --- Admin : utilisateurs ---
const ROLES = ['admin', 'operateur', 'observateur'];
app.get('/api/users', auth, need('admin'), (req, res) => res.json(db.prepare('SELECT id,username,role,active,last_login FROM users').all()));
app.post('/api/users', auth, need('admin'), (req, res) => {
const { username, password, role } = req.body || {};
if (!/^[\w.-]{3,32}$/.test(username || '') || (password || '').length < 8 || !ROLES.includes(role)) return res.status(400).json({ error: 'Identifiant (3-32 car.), mot de passe (8 car. min) ou rôle invalide' });
try { db.prepare('INSERT INTO users(username,password_hash,role) VALUES(?,?,?)').run(username, bcrypt.hashSync(password, 12), role); }
catch { return res.status(409).json({ error: 'Identifiant déjà utilisé' }); }
audit(req.user.username, 'utilisateur_cree', `${username} (${role})`); res.json({ ok: true });
});
app.patch('/api/users/:id', auth, need('admin'), (req, res) => {
const { role, active, password } = req.body || {}, id = +req.params.id;
if (id === req.user.id && (active === false || (role && role !== 'admin'))) return res.status(400).json({ error: 'Vous ne pouvez pas retirer vos propres droits' });
if (role) { if (!ROLES.includes(role)) return res.status(400).json({ error: 'Rôle invalide' }); db.prepare('UPDATE users SET role=? WHERE id=?').run(role, id); }
if (typeof active === 'boolean') db.prepare('UPDATE users SET active=? WHERE id=?').run(+active, id);
if (password) { if (password.length < 8) return res.status(400).json({ error: 'Mot de passe trop court' }); db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(password, 12), id); }
audit(req.user.username, 'utilisateur_modifie', id); res.json({ ok: true });
});
app.delete('/api/users/:id', auth, need('admin'), (req, res) => {
if (+req.params.id === req.user.id) return res.status(400).json({ error: 'Vous ne pouvez pas vous supprimer' });
db.prepare('DELETE FROM users WHERE id=?').run(req.params.id); audit(req.user.username, 'utilisateur_supprime', req.params.id); res.json({ ok: true });
});
app.get('/api/audit', auth, need('admin'), (req, res) => res.json(db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 200').all()));
app.get('/api/nodes', auth, (req, res) => res.json(db.prepare('SELECT id,name,last_seen FROM nodes').all().map(n => ({ ...n, age: n.last_seen ? Date.now() - n.last_seen : null }))));
app.get('/api/settings', auth, (req, res) => res.json(cfg()));
app.put('/api/settings', auth, need('admin'), (req, res) => {
const b = req.body || {}, ok = k => Number.isFinite(+b[k]);
if (!['t_warn', 't_danger', 'h_min'].every(ok) || +b.t_warn >= +b.t_danger || +b.h_min < 0 || +b.h_min > 100) return res.status(400).json({ error: 'Seuils invalides (vigilance < danger, humidité 0-100)' });
const st = db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
['t_warn', 't_danger', 'h_min'].forEach(k => st.run(k, String(+b[k])));
audit(req.user.username, 'seuils_modifies', JSON.stringify(cfg())); res.json(cfg());
});
app.post('/api/command', auth, need('admin', 'operateur'), (req, res) => {
pending = { ...pending, buzzer: !!(req.body || {}).buzzer }; audit(req.user.username, 'commande_buzzer', pending.buzzer); res.json({ ok: true });
});
app.post('/api/me/password', auth, (req, res) => {
const { old, neu } = req.body || {}, u = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
if (!u || !bcrypt.compareSync(String(old || ''), u.password_hash)) return res.status(400).json({ error: 'Ancien mot de passe incorrect' });
if ((neu || '').length < 8) return res.status(400).json({ error: 'Nouveau mot de passe trop court (8 caractères min)' });
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(neu, 12), u.id); audit(u.username, 'mot_de_passe_change'); res.json({ ok: true });
});
app.get('/api/system', auth, (req, res) => {
  const os = require('os'); let temp = null; try { temp = +fs.readFileSync('/sys/class/thermal/thermal_zone0/temp', 'utf8') / 1000; } catch {}
  res.json({ uptime: os.uptime(), load: os.loadavg()[0], memFree: os.freemem(), memTotal: os.totalmem(), cpuTemp: temp, node: process.version, db: db.prepare('SELECT COUNT(*) c FROM measurements').get().c });
});

// --- Pages ---
app.get('/', auth, (req, res) => res.sendFile(path.join(__dirname, 'views', 'dashboard.html')));
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, '0.0.0.0', () => console.log(`ForestGuard : http://0.0.0.0:${PORT}`));
