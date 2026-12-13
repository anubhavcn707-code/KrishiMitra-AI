# KrishiMitra AI — Voice-First Crop Health Assistant

Built for **Hack Odisha 6.0 – Problem Statement 1: Agriculture**.

KrishiMitra AI is a voice-first, multilingual agricultural crop-health assistant designed for Indian farmers (Hindi, Bengali, English, and code-mixed speech). It converts farmer voice descriptions into structured crop-health reports, supports voice-based corrections without typing, and runs a deterministic rule-based emergency escalation engine grounded in public agricultural extension guidelines.

## Technology Stack

- **Frontend**: React, Vite, Tailwind CSS v4, Lucide React, jsPDF
- **Backend**: Node.js, Express, Mongoose, Multer
- **Database**: MongoDB Atlas
- **Voice & AI (Gnani Vachana Platform)**:
  - **STT**: Gnani Prisma v3.0 (`POST /stt/v3`)
  - **LLM**: Gnani Evon v3.5 (`POST /v1/chat/completions`)
  - **TTS**: Gnani Timbre v3.0 (`POST /api/v1/tts/inference`)

## Setup

1. Configure backend environment variables by copying `server/.env.example` to `server/.env`:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/krishimitra?retryWrites=true&w=majority
   GNANI_API_KEY=your_gnani_vachana_api_key_here
   GNANI_BASE_URL=https://api.vachana.ai
   CLIENT_ORIGIN=http://localhost:5173
   ```
2. Install dependencies (if not already installed):
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```
3. Run development servers (Express backend + Vite React frontend):
   ```bash
   npm run dev
   ```
4. Run backend tests:
   ```bash
   npm test
   ```
5. Build frontend for production:
   ```bash
   npm run build
   ```

## Deterministic Emergency Escalation Rules

Emergency escalation is evaluated deterministically on the backend (`server/src/services/escalationEngine.js`) across English, Hindi, Bengali, and code-mixed inputs — never left solely to LLM judgment:

1. **Yellowing spreading across the entire plot** (`YELLOWING_WHOLE_PLOT`) — *ICAR-NCIPM Integrated Pest Management Guidelines & IRRI Rice Knowledge Bank*
2. **Sudden widespread crop wilting** (`SUDDEN_WIDESPREAD_WILTING`) — *ICAR-IARI Crop Health Advisory & FAO Plant Production and Protection Guidelines*
3. **Large pest swarm** (`LARGE_PEST_SWARM`) — *Directorate of Plant Protection, Quarantine & Storage (DPPQS, Govt. of India) & FAO Pest Outbreak Surveillance Protocol*

Safety guardrails strictly prevent pesticide names, chemical dosages, treatment advice, or confirmed disease diagnoses.
