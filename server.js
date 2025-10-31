const express = require('express');
const { WebSocketServer } = require('ws');
const admin = require('firebase-admin');
const { v4: uuidv4 } = require('uuid');

admin.initializeApp({
  credential: admin.credential.cert(require('./rupeedesk7-firebase-adminsdk-fbsvc-c9511d3eb7.json')),
  databaseURL: "https://rupeedesk7-default-rtdb.firebaseio.com"
});

const db = admin.firestore();
const app = express();
const port = 3000;
const wss = new WebSocketServer({ noServer: true });

let activeSessions = new Map();

app.get('/pair', async (req, res) => {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const id = uuidv4();
  await db.collection('wa_bindings').doc(id).set({
    code,
    status: 'waiting',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  res.json({ pairCode: code, id });
});

wss.on('connection', (ws) => {
  console.log('📶 Client connected');

  ws.on('message', async (msg) => {
    try {
      const data = JSON.parse(msg);
      if (data.type === 'bind') {
        const { code, waNumber } = data;
        const snapshot = await db.collection('wa_bindings').where('code', '==', code).get();

        if (snapshot.empty) return ws.send(JSON.stringify({ error: 'Invalid code' }));

        const doc = snapshot.docs[0];
        await doc.ref.update({
          status: 'active',
          waNumber,
          lastActive: admin.firestore.FieldValue.serverTimestamp(),
        });

        activeSessions.set(waNumber, ws);
        ws.send(JSON.stringify({ success: true, message: 'WhatsApp bound successfully!' }));
      }

      if (data.type === 'send_message') {
        const { to, text } = data;
        console.log(`💬 ${to}: ${text}`);
        ws.send(JSON.stringify({ sent: true, to }));
      }
    } catch (err) {
      console.error(err);
    }
  });

  ws.on('close', () => console.log('❌ Client disconnected'));
});

setInterval(async () => {
  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  const expired = await db.collection('wa_bindings')
    .where('createdAt', '<', cutoff)
    .get();

  expired.forEach(doc => doc.ref.delete());
  console.log(`🧹 Cleaned ${expired.size} expired bindings`);
}, 600000);

const server = app.listen(port, () => {
  console.log(`🚀 WhatsApp Rental Server running on http://localhost:${port}`);
});
server.on('upgrade', (req, socket, head) => {
  wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
});
