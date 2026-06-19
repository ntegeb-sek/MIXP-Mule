# MULE CRM
## MIXP Uganda Lead Engine — powered by MediCloudOne

A full-stack CRM built to manage the MIXP market launch in Uganda's dental sector. Tracks 50 target dental clinics from "Discovered" through to "Closed / Onboarding" on `onboard.mixp.co.uk`.

---

## Tech Stack

| Layer    | Technology                         |
|----------|------------------------------------|
| Backend  | Node.js 22+ · Express · SQLite (built-in `node:sqlite`) |
| Frontend | React 18 · Vite · Recharts         |
| Auth     | JWT (8h expiry) · bcryptjs          |
| DB       | SQLite (zero external dependencies) |

---

## Quick Start (Local Dev)

### Prerequisites
- Node.js **v22+** (required for built-in `node:sqlite`)
- npm

### 1. Clone & install
```bash
git clone <repo-url>
cd MIXP-Mule

# Install backend deps
cd backend && npm install && cd ..

# Install frontend deps
cd frontend && npm install && cd ..
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit JWT_SECRET for production
```

### 3. Seed the database
```bash
node --experimental-sqlite backend/db/seed.js
```

### 4. Run in development
```bash
# Terminal 1 — API server (port 3001)
cd backend && NODE_OPTIONS=--experimental-sqlite node server.js

# Terminal 2 — Frontend (port 5173)
cd frontend && npm run dev
```

### 5. Production build
```bash
cd frontend && npm run build
# Backend serves the built frontend automatically
cd backend && NODE_OPTIONS=--experimental-sqlite node server.js
```

---

## Default Login Credentials

| Role       | Email                  | Password       |
|------------|------------------------|----------------|
| Admin      | ntegeb@gmail.com       | admin123       |
| Expert     | expert@mixp.co.uk      | expert123      |
| Freelancer | alex@mule.ug           | freelancer123  |

> **Change all passwords before deploying to production.**

---

## Features

### Pipeline Management
Six-stage funnel tracking every clinic from first contact to onboarding:
`Discovered → Socially Engaged → In Cold Outreach → Ready for Expert → Pitch Scheduled → Closed / Onboarding`

### Role-Based Access Control
- **Admin**: Full access — all clinics, team management, pipeline moves, HITL gates
- **Expert**: Full access except user management
- **Freelancer**: Restricted to assigned clinics only; cannot export data

### Social Media Checklist
Daily batch of 5 assigned clinics with 3-step routine:
1. Like & Comment on recent post
2. Share MIXP/MediCloudOne content + tag clinic
3. Send DM with hook message

Completing all 3 steps auto-advances clinic to "Socially Engaged".

### Call Logger
Inline call disposition logging with auto pipeline advancement:
- First call → auto-advances to "In Cold Outreach"
- "Ready for Expert" disposition → auto-advances pipeline

### KPI Dashboard
- **Pipeline funnel** — live counts per stage
- **Activity volume** — 7-day call chart per freelancer
- **Bottleneck metric** — avg hours: Ready for Expert → Pitch Scheduled
- **Pipeline velocity** — avg days: Discovered → Pitch Scheduled
- **Freelancer leaderboard** — calls, conversions, social tasks

---

## Project Structure

```
MIXP-Mule/
├── backend/
│   ├── db/
│   │   ├── adapter.js        # node:sqlite wrapper
│   │   ├── schema.sql        # Database schema
│   │   └── seed.js           # 7 users + 50 clinics
│   ├── middleware/
│   │   └── auth.js           # JWT auth + RBAC
│   ├── routes/
│   │   ├── auth.js
│   │   ├── clinics.js
│   │   ├── callLogs.js
│   │   ├── socialChecklists.js
│   │   └── dashboard.js
│   └── server.js
├── frontend/
│   └── src/
│       ├── pages/            # Dashboard, Clinics, ClinicDetail, SocialChecklist, Team, Login
│       ├── components/       # Layout, PipelineBadge
│       ├── AuthContext.jsx
│       └── api.js
├── .env.example
├── .gitignore
└── README.md
```

---

## Cloud Deployment (Ubuntu / VPS)

```bash
# 1. Install Node 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. Clone repo
git clone <repo-url> /opt/mule-crm && cd /opt/mule-crm

# 3. Install & seed
cd backend && npm install
node --experimental-sqlite db/seed.js

# 4. Build frontend
cd ../frontend && npm install && npm run build

# 5. Run with PM2
npm install -g pm2
cd /opt/mule-crm
pm2 start "NODE_OPTIONS=--experimental-sqlite node backend/server.js" --name mule-crm
pm2 save && pm2 startup
```

### Nginx reverse proxy
```nginx
server {
    listen 80;
    server_name your-domain.com;
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## ICP — Target Clinics

50 Uganda dental clinics across 4 tiers:
- **Top (12)** — Multi-branch, tech-enabled (Jubilee, Kay's, Victory Dental Hub, etc.)
- **Mid (20)** — Single-location Kampala private practices
- **Regional (8)** — Upcountry cities (Jinja, Mbarara, Gulu, Arua, etc.)
- **Hospital (10)** — Multi-specialty hospitals with dental wings (IHK, Nakasero, Nsambya, etc.)

All seeded with `partner_brand = "MIXP powered by MediCloudOne"`.

---

*Built for Badru / MIXP · MediCloudOne Uganda Launch · 2024*
