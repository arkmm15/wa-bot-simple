const {
  default: makeWASocket,
  useSingleFileAuthState,
  fetchLatestBaileysVersion
} = require('@adiwajshing/baileys');
const P = require('pino');

const authFile = './auth_info.json';
const { state, saveState } = useSingleFileAuthState(authFile);

async function startBot() {
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    logger: P({ level: 'info' }),
    printQRInTerminal: true, // tampilkan QR di terminal
    auth: state,
    version
  });

  sock.ev.on('creds.update', saveState);

  sock.ev.on('connection.update', async (update) => {
    const { connection } = update;
    if (connection === 'open') {
      console.log('✅ Bot terhubung ke WhatsApp!');
    } else if (connection === 'close') {
      console.log('❌ Koneksi terputus. Bot akan mencoba ulang...');
      startBot();
    }
  });

  // contoh: generate pairing code
  // nomor WA target HARUS ditulis dengan kode negara (misalnya: 628xxxxxxx untuk Indonesia)
  // aktifkan hanya sekali saat perlu pairing
  const nomor = '6281234567890'; // ubah ke nomor kamu
  if (!sock.authState.creds.registered) {
    try {
      const pairingCode = await sock.requestPairingCode(nomor);
      console.log('🔑 Pairing Code:', pairingCode);
      console.log('👉 Buka WhatsApp > Linked Devices > Masukkan kode ini');
    } catch (err) {
      console.error('Gagal membuat pairing code:', err);
    }
  }

  // handler pesan masuk
  sock.ev.on('messages.upsert', async (m) => {
    const msg = m.messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const sender = msg.key.remoteJid;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';

    if (text.toLowerCase() === 'ping') {
      await sock.sendMessage(sender, { text: 'Pong 🏓' });
    }
  });

  return sock;
}

startBot().catch(err => console.error('Bot error:', err));