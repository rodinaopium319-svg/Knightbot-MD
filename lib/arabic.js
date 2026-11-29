// تعريب البوت: أسماء أوامر عربية + ترجمة الردود للعربي
const fs = require('fs');
const path = require('path');

const ALIASES = {
    'اوامر': 'help', 'أوامر': 'help', 'القائمة': 'help', 'قائمة': 'help', 'مساعدة': 'help', 'مساعده': 'help',
    'بنج': 'ping', 'حي': 'alive', 'شغال': 'alive', 'نطق': 'tts', 'المالك': 'owner',
    'نكتة': 'joke', 'نكتة_': 'joke', 'اقتباس': 'quote', 'معلومة': 'fact', 'طقس': 'weather', 'اخبار': 'news', 'أخبار': 'news',
    'كلمات': 'lyrics', 'معلومات_الجروب': 'groupinfo', 'جروب': 'groupinfo', 'الادمن': 'staff', 'ادمنز': 'staff',
    'ترجم': 'trt', 'ترجمة': 'trt', 'لقطة': 'ss', 'رابط': 'url',
    'طرد': 'kick', 'ترقية': 'promote', 'رفع': 'promote', 'تنزيل': 'demote', 'كتم': 'mute', 'الغاء_كتم': 'unmute',
    'حظر': 'ban', 'الغاء_حظر': 'unban', 'حذف': 'delete', 'تحذير': 'warn', 'تحذيرات': 'warnings',
    'منع_روابط': 'antilink', 'منع_شتائم': 'antibadword', 'مسح': 'clear', 'تاج': 'tag', 'منشن_للكل': 'tagall', 'تاج_للكل': 'tagall',
    'اخفاء_تاج': 'hidetag', 'شات_بوت': 'chatbot', 'ترحيب': 'welcome', 'وداع': 'goodbye', 'وضع': 'mode',
    'ملصق': 'sticker', 'ستيكر': 'sticker', 'صورة': 'simage', 'اغنية': 'song', 'أغنية': 'song', 'اغنيه': 'song',
    'تشغيل': 'play', 'شغل': 'play', 'فيديو': 'video', 'انستا': 'instagram', 'تيكتوك': 'tiktok', 'فيسبوك': 'facebook',
    'سبوتيفاي': 'spotify', 'اكس_او': 'tictactoe', 'مشنقة': 'hangman', 'تخمين': 'guess', 'اسئلة': 'trivia', 'إجابة': 'answer', 'اجابة': 'answer',
    'صراحة': 'truth', 'جرأة': 'dare', 'ذكاء': 'gpt', 'جيميني': 'gemini', 'تخيل': 'imagine', 'ميم': 'meme',
    'ازالة_الخلفية': 'removebg', 'تحسين': 'remini', 'ضبابية': 'blur', 'مدح': 'compliment', 'شتيمة': 'insult', 'غزل': 'flirt',
    'تصبح_على_خير': 'goodnight', 'شخصية': 'character', 'سفينة': 'ship', 'اعدادات': 'settings', 'إعدادات': 'settings',
    'تحديث': 'update', 'قراءة_تلقائية': 'autoread', 'كتابة_تلقائية': 'autotyping', 'مضاد_مكالمات': 'anticall', 'مضاد_حذف': 'antidelete',
    'حالة_تلقائية': 'autostatus', 'مسح_الجلسة': 'clearsession', 'مسح_مؤقت': 'cleartmp', 'تحويل_صوت': 'mp3',
    'مرة_واحدة': 'vv', 'بوت': 'bot'
};

// يحوّل ".اوامر xyz" إلى ".help xyz"
function normalizeCommand(text) {
    if (!text || text[0] !== '.') return text;
    const m = text.match(/^\.(\S+)([\s\S]*)$/);
    if (!m) return text;
    const en = ALIASES[m[1]] || ALIASES[m[1].replace(/\u0640/g, '')];
    return en ? '.' + en + m[2] : text;
}

// ---- ترجمة الردود ----
async function translate(text) {
    const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ar&dt=t&q=' + encodeURIComponent(text);
    const r = await fetch(u, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error('translate http ' + r.status);
    const j = await r.json();
    return [j[0].map(x => x[0]).join('')];
}
const CACHE_FILE = path.join(__dirname, '..', 'data', 'i18n-cache.json');
let cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')); } catch { }
let dirty = false;
setInterval(() => { if (dirty) { try { fs.writeFileSync(CACHE_FILE, JSON.stringify(cache)); dirty = false; } catch { } } }, 30000).unref();

const latin = /[A-Za-z]{3,}/;
const arabicChar = /[\u0600-\u06FF]/g;

async function trLine(line) {
    if (!latin.test(line) || !translate) return line;
    const arCount = (line.match(arabicChar) || []).length;
    const laCount = (line.match(/[A-Za-z]/g) || []).length;
    if (arCount > laCount) return line;
    if (cache[line]) return cache[line];
    // احمي الروابط والأوامر والمنشن
    const keep = [];
    const masked = line.replace(/(https?:\/\/\S+|@\d+|\.[a-z0-9]{2,}\b|`[^`]*`)/gi, m => { keep.push(m); return `{${keep.length - 1}}`; });
    if (!latin.test(masked.replace(/\{\d+\}/g, ''))) return line;
    try {
        const r = await Promise.race([
            translate(masked),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000)),
        ]);
        let out = Array.isArray(r) ? r[0] : String(r);
        if (!out) return line;
        out = out.replace(/\{\s*(\d+)\s*\}/g, (_, i) => keep[+i] !== undefined ? keep[+i] : '');
        if ((out.match(/\{\d+\}/g) || []).length) return line;
        cache[line] = out; dirty = true;
        return out;
    } catch (e) { console.error("i18n err", e.message); return line; }
}

async function trText(text) {
    if (typeof text !== 'string' || text.length > 700 || !latin.test(text)) return text;
    const lines = text.split('\n');
    const out = [];
    for (const l of lines) out.push(await trLine(l));
    return out.join('\n');
}

// نترجم رسائل النص فقط (مش الكابشن بتاع الميديا عشان عناوين الأغاني)
async function localize(content) {
    if (content && typeof content === 'object' && typeof content.text === 'string' && !content.image && !content.video && !content.audio && !content.document && !content.sticker && !content.noTranslate) {
        return { ...content, text: await trText(content.text) };
    }
    return content;
}

function wrapSock(sock) {
    if (sock.sendRaw) return sock;
    const orig = sock.sendMessage.bind(sock);
    sock.sendRaw = orig;
    sock.sendMessage = async (jid, content, opts) => orig(jid, await localize(content), opts);
    return sock;
}

module.exports = { normalizeCommand, localize, wrapSock, ALIASES };
