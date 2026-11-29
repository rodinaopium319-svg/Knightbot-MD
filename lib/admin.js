// صفحة التحكم (عربي): ربط بكود، جمل، كلمة سرية، سرعة بالمللي ثانية
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sentences = require('./sentences');

const DATA = path.join(__dirname, '..', 'data');
const TOKEN_FILE = path.join(DATA, 'admin-password.txt');
const BOTCFG = path.join(DATA, 'bot-config.json');

function adminPassword() {
    if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
    try { return fs.readFileSync(TOKEN_FILE, 'utf8').trim(); } catch { }
    const p = crypto.randomBytes(5).toString('hex');
    fs.mkdirSync(DATA, { recursive: true });
    fs.writeFileSync(TOKEN_FILE, p);
    return p;
}
const PASSWORD = adminPassword();
const SESSIONS = new Set();

function readBotCfg() { try { return JSON.parse(fs.readFileSync(BOTCFG, 'utf8')); } catch { return {}; } }
function writeBotCfg(o) { fs.writeFileSync(BOTCFG, JSON.stringify({ ...readBotCfg(), ...o }, null, 2)); }

function body(req, limit = 2_000_000) {
    return new Promise((resolve, reject) => {
        let b = ''; req.on('data', c => { b += c; if (b.length > limit) { reject(new Error('big')); req.destroy(); } });
        req.on('end', () => resolve(b)); req.on('error', reject);
    });
}
function cookie(req, k) {
    const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(k + '='));
    return m ? decodeURIComponent(m.slice(k.length + 1)) : '';
}
function json(res, code, o) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(o));
}

const LOGIN = `<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>دخول</title>
<body style="margin:0;background:#0f1419;color:#e7e9ea;font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center">
<form method="post" action="/login" style="background:#1a222c;padding:24px;border-radius:14px;width:290px">
<h2 style="margin-top:0">🔐 لوحة التحكم</h2><input name="password" type="password" placeholder="كلمة السر" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:0;margin-bottom:10px">
<button style="width:100%;padding:10px;border:0;border-radius:8px;background:#1d9bf0;color:#fff;font-size:16px">دخول</button></form></body></html>`;

const PAGE = fs.readFileSync(path.join(__dirname, 'admin-page.html'), 'utf8');

function start(getSock) {
    const port = Number(process.env.PORT) || 3000;
    const server = http.createServer(async (req, res) => {
        try {
            const url = new URL(req.url, 'http://x');
            if (req.method === 'POST' && url.pathname === '/login') {
                const p = new URLSearchParams(await body(req, 5000)).get('password') || '';
                const ok = p.length === PASSWORD.length && crypto.timingSafeEqual(Buffer.from(p), Buffer.from(PASSWORD));
                if (!ok) { res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(LOGIN.replace('<h2', '<p style="color:#f4212e">كلمة السر غلط</p><h2')); }
                const t = crypto.randomBytes(24).toString('hex'); SESSIONS.add(t);
                res.writeHead(302, { 'Set-Cookie': `s=${t}; HttpOnly; Path=/; SameSite=Strict; Max-Age=2592000`, Location: '/' });
                return res.end();
            }
            if (!SESSIONS.has(cookie(req, 's'))) {
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(LOGIN);
            }
            if (req.method === 'GET' && url.pathname === '/') {
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(PAGE);
            }
            if (req.method === 'GET' && url.pathname === '/api/state') {
                const sock = getSock();
                return json(res, 200, {
                    connected: !!(sock && sock.user),
                    user: sock && sock.user ? sock.user.id.split(':')[0].split('@')[0] : null,
                    registered: !!(sock && sock.authState && sock.authState.creds.registered),
                    owner: (readBotCfg().ownerNumber || ''),
                    ...sentences.getConfig(),
                });
            }
            if (req.method === 'POST' && url.pathname === '/api/pair') {
                const sock = getSock();
                const phone = String(JSON.parse(await body(req, 2000)).phone || '').replace(/[^0-9]/g, '');
                if (phone.length < 8) return json(res, 400, { error: 'اكتب الرقم كامل بكود الدولة، مثال 201012345678' });
                if (!sock) return json(res, 503, { error: 'البوت لسه بيشتغل، جرب بعد ثواني' });
                if (sock.authState.creds.registered) return json(res, 400, { error: 'الرقم مربوط بالفعل' });
                let code = await sock.requestPairingCode(phone);
                code = code && code.match(/.{1,4}/g) ? code.match(/.{1,4}/g).join('-') : code;
                return json(res, 200, { code });
            }
            if (req.method === 'POST' && url.pathname === '/api/save') {
                const d = JSON.parse(await body(req));
                const st = sentences.update(d);
                if (d.owner !== undefined) {
                    const n = String(d.owner).replace(/[^0-9]/g, '');
                    writeBotCfg({ ownerNumber: n }); if (n) require('../settings').ownerNumber = n;
                }
                return json(res, 200, { ok: true, state: st });
            }
            if (req.method === 'POST' && url.pathname === '/api/unlink') {
                sentences.stopAll();
                const sock = getSock();
                try { if (sock && sock.user) await sock.logout(); else throw new Error('not connected'); }
                catch (e) {
                    try { fs.rmSync(path.join(__dirname, '..', 'session'), { recursive: true, force: true }); } catch { }
                    try { if (sock && sock.end) sock.end(undefined); } catch { }
                    if (global.restartBot) setTimeout(() => global.restartBot(), 1500);
                }
                return json(res, 200, { ok: true });
            }
            if (req.method === 'POST' && url.pathname === '/api/stop') {
                sentences.stopAll(); return json(res, 200, { ok: true });
            }
            res.writeHead(404); res.end('404');
        } catch (e) {
            console.error('admin error', e && e.message);
            json(res, 500, { error: 'حصل خطأ' });
        }
    });
    server.on('error', e => console.error('admin server error:', e.message));
    server.listen(port, '0.0.0.0', () => {
        console.log(`🌐 لوحة التحكم: http://localhost:${port}  | كلمة السر: ${PASSWORD}`);
    });
    return server;
}

module.exports = { start };
