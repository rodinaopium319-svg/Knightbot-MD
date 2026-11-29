const settings = require('../settings');
const fs = require('fs');
const path = require('path');

async function helpCommand(sock, chatId, message) {
    const helpMessage = `
╔═══════════════════╗
   *🤖 ${settings.botName}*
   الإصدار: *${settings.version}*
   تعديل: ${settings.botOwner}
╚═══════════════════╝

*الأوامر المتاحة* (تشتغل بالاسم العربي أو الإنجليزي):

🌐 *عامة*
➤ .اوامر  ➤ .بنج  ➤ .حي
➤ .نطق <نص>  ➤ .المالك
➤ .نكتة  ➤ .اقتباس  ➤ .معلومة
➤ .طقس <مدينة>  ➤ .اخبار
➤ .كلمات <اسم الأغنية>
➤ .ترجم <نص> <لغة>
➤ .لقطة <رابط>  ➤ .رابط
➤ .معلومات_الجروب  ➤ .الادمن

🎵 *التنزيل*
➤ .اغنية <اسم أو رابط>
➤ .تشغيل <اسم>
➤ .فيديو <اسم أو رابط>
➤ .انستا <رابط>  ➤ .تيكتوك <رابط>
➤ .فيسبوك <رابط>  ➤ .سبوتيفاي <اسم>

👮 *الإدارة (للأدمن)*
➤ .حظر @عضو  ➤ .الغاء_حظر @عضو
➤ .ترقية @عضو  ➤ .تنزيل @عضو
➤ .كتم <دقائق>  ➤ .الغاء_كتم
➤ .طرد @عضو  ➤ .حذف
➤ .تحذير @عضو  ➤ .تحذيرات @عضو
➤ .منع_روابط  ➤ .منع_شتائم
➤ .تاج <رسالة>  ➤ .تاج_للكل  ➤ .اخفاء_تاج
➤ .ترحيب on/off  ➤ .وداع on/off
➤ .شات_بوت  ➤ .مسح

🔒 *المالك*
➤ .وضع public/private
➤ .اعدادات  ➤ .تحديث
➤ .قراءة_تلقائية on/off
➤ .كتابة_تلقائية on/off
➤ .مضاد_مكالمات on/off
➤ .مضاد_حذف  ➤ .مسح_الجلسة

🎨 *صور وملصقات*
➤ .ملصق (رد على صورة)
➤ .صورة (رد على ملصق)
➤ .ازالة_الخلفية  ➤ .تحسين  ➤ .ضبابية
➤ .ميم  ➤ .emojimix 😀+😎

🎮 *ألعاب*
➤ .اكس_او @عضو  ➤ .مشنقة  ➤ .تخمين <حرف>
➤ .اسئلة  ➤ .اجابة <إجابة>
➤ .صراحة  ➤ .جرأة

🤖 *ذكاء اصطناعي*
➤ .ذكاء <سؤال>  ➤ .جيميني <سؤال>
➤ .تخيل <وصف>

🎯 *تسلية*
➤ .مدح @عضو  ➤ .غزل  ➤ .شخصية @عضو
➤ .سفينة @عضو  ➤ .تصبح_على_خير

✍️ *الجمل*
اكتب الكلمة السرية (من رقم المالك) والبوت يبعت الجمل جملة جملة، واكتبها تاني يوقف. الجمل والسرعة والكلمة من لوحة التحكم.

وفي أوامر تانية إنجليزي زي: .attp .ice .neon .fire .hug .kiss (اكتب الأمر بالإنجليزي).`;

    try {
        const imagePath = path.join(__dirname, '../assets/bot_image.jpg');
        
        if (fs.existsSync(imagePath)) {
            const imageBuffer = fs.readFileSync(imagePath);
            
            await sock.sendMessage(chatId, {
                image: imageBuffer,
                caption: helpMessage,
                contextInfo: {
                    forwardingScore: 1,
                    isForwarded: true,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: '120363161513685998@newsletter',
                        newsletterName: 'عبدو بوليس',
                        serverMessageId: -1
                    }
                }
            },{ quoted: message });
        } else {
            console.error('Bot image not found at:', imagePath);
            await sock.sendMessage(chatId, { 
                text: helpMessage,
                contextInfo: {
                    forwardingScore: 1,
                    isForwarded: true,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: '120363161513685998@newsletter',
                        newsletterName: 'عبدو بوليس',
                        serverMessageId: -1
                    } 
                }
            });
        }
    } catch (error) {
        console.error('Error in help command:', error);
        await sock.sendMessage(chatId, { text: helpMessage });
    }
}

module.exports = helpCommand;