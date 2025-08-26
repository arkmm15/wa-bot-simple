const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason
} = require('@adiwajshing/baileys');
const P = require('pino');

async function startBot() {
  // gunakan MultiFileAuth agar lebih stabil
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: P({ level: 'silent' }),
    printQRInTerminal: true, // QR muncul di terminal
    auth: state,
    browser: ['TermuxBot', 'Chrome', '20.0']
  });

  // simpan sesi saat update
  sock.ev.on('creds.update', saveCreds);

  // handle koneksi
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') {
      console.log('✅ Bot berhasil konek ke WhatsApp!');
    } else if (connection === 'close') {
      const reason = lastDisconnect?.error?.output?.statusCode;
      console.log('❌ Koneksi terputus:', reason);
      startBot();
    }
  });

  // Pairing Code (aktifkan jika mau login dengan kode, bukan QR)
  if (!sock.authState.creds.registered) {
    const nomor = '6281234567890'; // ubah ke nomor kamu
    try {
      const pairingCode = await sock.requestPairingCode(nomor);
      console.log('🔑 Pairing Code untuk', nomor, ':', pairingCode);
      console.log('👉 Buka WhatsApp > Linked Devices > Pair with Code');
    } catch (err) {
      console.error('Gagal membuat pairing code:', err);
    }
  }

  // handler pesan masuk
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const sender = msg.key.remoteJid;
    const text =
      msg.message.conversation ||
      msg.message
