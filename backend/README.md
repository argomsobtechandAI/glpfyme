# GLPFYME Backend Engine

The GLPFYME backend is a high-performance Node.js service powered by Supabase and OpenAI Vision, designed to automate clinical health tracking and predictive analytics.

## 🚀 Key Modules

### 1. AI Biomarker Extraction
- **Technology**: OpenAI GPT-4o Vision.
- **Function**: Automatically extracts 18 critical parameters (Metabolic, Lipid, Liver, Kidney, Nutrients) from lab report images/PDFs.
- **Table**: `public.health_metrics`

### 2. Dr. Chadha's Prediction Engine
- **Service**: `src/services/prediction.service.js`
- **Logic**: 
  - Calculates a **Health Index (0-100)**.
  - Groups markers into **5 Health Pillars**.
  - Correlates **Lifestyle Data** (Steps, Sleep) with **Blood Biomarkers**.
  - Generates **Clinical Scenarios** (e.g., Ozempic Face, Liver Stress).

### 3. Storage & CDN
- **Location**: `public/Reports/` (Local VPS storage).
- **Access**: Served via `http://<domain>/Reports/<filename>`.
- **Purpose**: Cost-effective, high-speed hosting of medical documents.

---

## 🛠 API Reference

### **Auth** (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/login` | Sign in with email/pass |
| POST | `/register` | Sign up with profile metadata |

### **Health & AI** (`/api/blood-reports`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/upload` | Upload report + AI Extraction |
| GET | `/my-reports` | Fetch user's report history |

### **Prediction** (`/api/prediction`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/summary` | Latest Health Index & Pillars |
| GET | `/trends` | Historical health data |

---

## ⚙️ Development & Scripts

### Environment Variables
Required in `.env`:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (For admin scripts)
- `OPENAI_API_KEY`

### Seeding Admin
To create a Super Admin account:
```bash
node scripts/seed-admin.js
```

### Starting the Server
```bash
npm install
npm run dev
```
