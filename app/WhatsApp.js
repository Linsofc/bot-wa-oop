const {
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
} = require("baileys-linsofc");
const P = require("pino");
const qrcode = require("qrcode-terminal");
const readline = require("readline");
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

const prompt = (query) => new Promise((resolve) => rl.question(query, resolve));

class WhatsAppBot {
    constructor(authFile, printQRInTerminal = true) {
        this.authFile = authFile;
        this.printQRInTerminal = printQRInTerminal;
        this.sock = null;
    }

    async start() {
        const { state, saveCreds } = await useMultiFileAuthState(this.authFile);
        const { version } = await fetchLatestBaileysVersion();
        this.sock = makeWASocket({
            logger: P({ level: "silent" }),
            auth: state,
            version,
        });

        if (
            !this.printQRInTerminal &&
            !this.sock.user &&
            !this.sock.authState.creds.registered
        ) {
            const phoneNumber = await prompt(
                "Enter your phone number (with country code): "
            );
            const code = await this.sock.requestPairingCode(phoneNumber);
            console.log("Your Code is: ", code);
        }

        this.sock.ev.on("creds.update", saveCreds);
        this.sock.ev.on("connection.update", (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr && this.printQRInTerminal) {
                qrcode.generate(qr, { small: true });
            }

            if (connection === "close") {
                const shouldReconnect =
                    (lastDisconnect.error || {}).output ||
                    lastDisconnect.error === "connection closed";
                console.log("connection closed due to ", lastDisconnect.error, {
                    shouldReconnect,
                });
                if (shouldReconnect) {
                    this.start();
                }
            } else if (connection === "open") {
                console.log("opened connection");
            }
        });

        this.sock.ev.on("messages.upsert", async (m) => {
            console.log(JSON.stringify(m, undefined, 2));
        });
    }
}
module.exports = WhatsAppBot;
