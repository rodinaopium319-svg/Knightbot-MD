# تشغيل البوت (عربي)

## على تيرمكس (موبايلك)
```
pkg update && pkg install nodejs-lts git ffmpeg python -y
git clone -b arabic-sentences https://github.com/rodinaopium319-svg/Knightbot-MD.git
cd Knightbot-MD
npm install --legacy-peer-deps --ignore-scripts
node index.js
```
(الـ --ignore-scripts عشان مكتبة الصور sharp مبتتركبش على تيرمكس؛ أوامر الصور بس هي اللي مش هتشتغل، والباقي شغال.)
افتح المتصفح على `http://localhost:3000` وادخل بكلمة السر اللي بتظهر في التيرمكس.
عشان يفضل شغال: `termux-wake-lock` وقفل توفير البطارية للتيرمكس، ويفضل `tmux` أو `pm2`.

## على استضافة لوحة (Kerit / HeavenCloud ...)
ارفع الملفات، أمر التشغيل `node index.js`، ومتغير `PORT` هو بورت اللوحة. حط `ADMIN_PASSWORD` في ملف `.env` لو عايز كلمة سر بتاعتك.

## الربط
من لوحة التحكم اكتب رقمك بكود الدولة واضغط "اطلب كود الربط"، وبعدين في واتساب: الأجهزة المرتبطة ← ربط جهاز ← الربط برقم الهاتف.

## الجمل
في اللوحة: اكتب الجمل أو ارفع ملف txt (جملة في كل سطر)، حدد الكلمة السرية والسرعة بالمللي ثانية، واحفظ. اكتب الكلمة السرية من رقم المالك في أي شات والبوت يبدأ يبعت. اكتبها تاني يوقف.
