# WhatsApp Rental Server (WebSocket + Firestore)

### Setup Instructions
1. Upload Firebase Admin SDK JSON (already included as `rupeedesk7-firebase-adminsdk-fbsvc-c9511d3eb7.json`).
2. Run:
   ```bash
   npm install
   node server.js
   ```
3. API Endpoint: `GET /pair` → Returns a new pairing code.
4. WebSocket: Connect via `ws://<your-vm-ip>:3000`
5. Auto deletes expired bindings every 10 minutes.
