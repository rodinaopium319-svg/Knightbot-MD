// محرك الجمل: يبعت الجمل جملة جملة لما المالك يكتب الكلمة السرية
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'sentences.json');
const DEFAULTS = {
    sentences: [],
    secret: 'شر',
    speedMs: 1000,
    repeat: false,
    deleteSecret: true,
    suffix: '',
};
const MIN_SPEED = 100;
const MAX_SPEED = 600000;

let cfg = load();
const runs = new Map(); // chatId -> { idx, running, token }

function load() {
    try {
        return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
    } catch {
        return { ...DEFAULTS };
    }
}

function save() {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(cfg, null, 2));
}

function parseSentences(input) {
    const arr = Array.isArray(input) ? input : String(input || '').split(/\r?\n/);
    return arr.map(s => String(s).replace(/\s+$/g, '')).filter(s => s.trim().length > 0).slice(0, 5000);
}

function getConfig() {
    return { ...cfg, running: [...runs.entries()].filter(([, r]) => r.running).map(([id]) => id) };
}

function update(patch) {
    if (patch.sentences !== undefined) cfg.sentences = parseSentences(patch.sentences);
    if (patch.secret !== undefined) {
        const s = String(patch.secret).trim();
        if (s) cfg.secret = s;
    }
    if (patch.speedMs !== undefined) {
        const n = Math.round(Number(patch.speedMs));
        if (Number.isFinite(n)) cfg.speedMs = Math.min(MAX_SPEED, Math.max(MIN_SPEED, n));
    }
    if (patch.repeat !== undefined) cfg.repeat = !!patch.repeat;
    if (patch.suffix !== undefined) cfg.suffix = String(patch.suffix).trim().slice(0, 200);
    if (patch.deleteSecret !== undefined) cfg.deleteSecret = !!patch.deleteSecret;
    save();
    return getConfig();
}

function stopAll() {
    for (const r of runs.values()) { r.running = false; r.token++; }
}

async function loop(sock, chatId, run, token) {
    while (run.running && run.token === token) {
        if (!cfg.sentences.length) { run.running = false; break; }
        if (run.idx >= cfg.sentences.length) {
            if (cfg.repeat) run.idx = 0;
            else { run.running = false; run.idx = 0; break; }
        }
        const base = cfg.sentences[run.idx];
        const text = cfg.suffix ? base + ' ' + cfg.suffix : base;
        // لو الإضافة فيها @رقم نخليها منشن حقيقي
        const mentions = [...cfg.suffix.matchAll(/@(\d{7,15})/g)].map(m => m[1] + '@s.whatsapp.net');
        try {
            await (sock.sendRaw || sock.sendMessage)(chatId, mentions.length ? { text, mentions } : { text });
            run.idx++;
        } catch (e) {
            console.error('sentences: send failed', e?.message || e);
            await new Promise(r => setTimeout(r, 5000));
            continue;
        }
        await new Promise(r => setTimeout(r, cfg.speedMs));
    }
}

// returns true if the message was the secret word (and was consumed)
async function handle(sock, message, rawText, chatId, isAllowed) {
    if (!isAllowed || !rawText) return false;
    if (rawText.trim() !== cfg.secret) return false;

    let run = runs.get(chatId);
    if (!run) { run = { idx: 0, running: false, token: 0 }; runs.set(chatId, run); }

    if (cfg.deleteSecret && message.key.fromMe) {
        try { await sock.sendMessage(chatId, { delete: message.key }); } catch { }
    }
    if (run.running) {
        run.running = false; run.token++;      // pause
        return true;
    }
    if (!cfg.sentences.length) return true;
    run.running = true; run.token++;
    loop(sock, chatId, run, run.token).catch(e => console.error('sentences loop', e));
    return true;
}

module.exports = { handle, getConfig, update, stopAll, parseSentences, MIN_SPEED };
