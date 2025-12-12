const WhatsAppBot = require("./app/WhatsApp");

(async () => {
    const bot = new WhatsAppBot("auth", false);
    await bot.start();
})();
