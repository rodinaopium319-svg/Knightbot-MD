const settings = {
  packname: 'عبدو بوليس',
  author: '‎',
  botName: "عبدو بوليس بوت",
  botOwner: 'عبدو بوليس', // Your name
  ownerNumber: '919876543210', //Set your number here without + symbol, just add country code & number without any space
  giphyApiKey: 'qnl7ssQChTdPjsKta2Ax2LMaGXz303tq',
  commandMode: "public",
  maxStoreMessages: 20, 
  storeWriteInterval: 10000,
  description: "This is a bot for managing group commands and automating tasks.",
  version: "3.0.5",
  updateZipUrl: "https://github.com/mruniquehacker/Knightbot-MD/archive/refs/heads/main.zip",
};

// تجاوزات من لوحة التحكم (data/bot-config.json)
try {
  const o = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'data', 'bot-config.json'), 'utf8'));
  if (o.ownerNumber) settings.ownerNumber = o.ownerNumber;
} catch {}

module.exports = settings;
