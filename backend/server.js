// ============================================================
// MULE CRM — Express Server
// MIXP Uganda Lead Engine
// ============================================================
const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('./db/adapter');
const fs = require('fs');

const PORT = process.env.PORT || 3001;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db', 'mule.db');
const SCHEMA_PATH = path.join(__dirname, 'db', 'schema.sql');
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

// ── Database setup ────────────────────────────────────────
const db = new Database(DB_PATH);
// pragmas set in adapter
const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
db.exec(schema);

// ── Express setup ─────────────────────────────────────────
const app = express();
app.use(cors({
  origin: ALLOWED_ORIGIN === '*' ? true : ALLOWED_ORIGIN,
  credentials: true,
}));
app.use(express.json());

// ── API Routes ────────────────────────────────────────────
app.use('/api/auth',              require('./routes/auth')(db));
app.use('/api/clinics',           require('./routes/clinics')(db));
app.use('/api/call-logs',         require('./routes/callLogs')(db));
app.use('/api/social-checklists', require('./routes/socialChecklists')(db));
app.use('/api/dashboard',         require('./routes/dashboard')(db));

// ── Health check ──────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', version: '1.0.0', project: 'MULE CRM' }));

// ── Serve frontend build (production) ─────────────────────
const frontendDist = path.join(__dirname, 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`\n🦷  MULE CRM Backend running on http://localhost:${PORT}`);
  console.log(`    MIXP powered by MediCloudOne — Uganda Lead Engine`);
  console.log(`    DB: ${DB_PATH}\n`);
});
