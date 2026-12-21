# KAVACH Global — Smart Tourist Safety & Travel Risk Intelligence

> A dual-persona tourist safety and travel risk intelligence SaaS platform combining live **Leaflet geofencing**, **SHA-256 tamper-evident Digital Tourist IDs**, **offline-first SMS telemetry compression**, and real-time **Command Center dispatch triage** — zero paid APIs, zero login walls.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-geo--kavach.netlify.app-0284c7?logo=netlify&logoColor=white)](https://geo-kavach.netlify.app/)
[![CI](https://github.com/MOHAMMAD-SAMEER-A/Smart_Tourist_Safety/actions/workflows/ci.yml/badge.svg)](https://github.com/MOHAMMAD-SAMEER-A/Smart_Tourist_Safety/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-0284c7?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?logo=typescript&logoColor=white)
![Leaflet](https://img.shields.io/badge/Map-Leaflet%20%2B%20OpenStreetMap-199900?logo=leaflet&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-Vitest%20%2B%20RTL-6e9f18?logo=vitest&logoColor=white)
![Security](https://img.shields.io/badge/npm%20audit-0%20vulnerabilities-10b981)

---

## Screenshots

| Desktop Split-Screen Demo (`1440px`) | Mobile Tourist Companion (`500px` Chrome floor) |
| --- | --- |
| ![Desktop Command & Split Demo](docs/screenshots/desktop-split.png) | ![Mobile Tourist Companion](docs/screenshots/mobile-tourist.png) |

### Full Split-Screen Command Center, Analytics & SHA-256 Audit Ledger (`1440px`)
![Full Command Center](docs/screenshots/desktop-command.png)

---

## Key Features

### Tourist Companion Mode
- **Verified Digital Tourist ID:** Generates region-scoped DIDs (`did:kavach:<region>:<hash>`), rotating short-lived checkpoint tokens, and real scannable SVG QR codes anchored to the audit ledger.
- **Live Safety Score (`0–100`):** Transparent factor breakdown covering terrain & weather advisories, crowd density, night-time risk, emergency facility proximity (Haversine distance), and active geofence penalties.
- **One-Tap / Hold SOS Flow:** Supports either a 1.5s hold gesture or a 3-second cancelable countdown that captures coordinates (real browser Geolocation API or interactive simulator), appends a SHA-256 block, generates a copyable emergency incident card, and dispatches instantly to the Command Center.
- **Trip Check-In Dead-Man Timer:** Configurable countdown timer with safe check-in logging and one-click overdue escalation simulation.
- **Offline-First PWA & Multilingual Toolkit:** Installable manifest + service worker app-shell caching, live online/offline banner, sub-40-char SMS telemetry compressor, local emergency numbers, and an emergency phrasebook supporting **English, Tamil (`தமிழ்`), and Hindi (`हिन्दी`)**.

### Tourism Authority Command Center
- **Real-Time Incident Triage Feed:** Instant same-tab and multi-tab sync via `BroadcastChannel` + `localStorage` (`zod`-validated), full workflow (`OPEN → ACKNOWLEDGED → DISPATCHED → RESOLVED`), and ticking SLA response timers.
- **Geofence & Hazard Manager:** Toggle hazard zones on/off or change severity (`SAFE` / `CAUTION` / `RESTRICTED`) and watch map polygons and Tourist Mode safety scores recalculate in real time.
- **Tamper-Evident Blockchain Audit Inspector:** Visual block explorer running **genuine FIPS 180-4 SHA-256** verification with interactive **Tamper Test**, **Verify Chain**, and **Restore Ledger** actions.
- **Safety & SLA Analytics:** Responsive **Recharts** visualizations for incident volume by region, active geofence risk mix, and dispatch funnel status.
- **Offline SMS Telemetry Decoder:** Decodes compressed packets (`SOS#9920N78119E#A86B58`) to plot stranded travelers directly onto the map and record an audit block.

### India-First + Global Destination Presets
- **India:** Madurai (`112 / 1363 / 108`), Ooty / Kodaikanal (`112 / 1363 / 108`), Goa (`112 / 1363 / 108`), Manali (`112 / 1363 / 108`).
- **Global:** Tokyo (`110 / 119 / JNTO`), Paris (`112 / 15 / 17`).

---

## System Architecture

```mermaid
flowchart LR
  subgraph Client["Browser / Offline-First PWA"]
    UI["Dual-Persona UI (Split / Command / Tourist)"]
    Store["SafetyContext (useReducer + Zod validation)"]
    BC["BroadcastChannel + localStorage"]
    Geo["Geofence Engine (Ray-Casting + Haversine)"]
    Risk["Safety Score Engine (0-100 Breakdown)"]
    Ledger["SHA-256 Hash-Chain Ledger"]
    SMS["Offline SMS Packer / Unpacker (<40 chars)"]
    Map["Leaflet + Free OpenStreetMap Tiles"]
    Charts["Lazy Recharts Analytics"]
    SW["Service Worker (App Shell Cache)"]
  end

  UI --> Store
  Store <--> BC
  Store --> Geo
  Geo --> Risk
  Store --> Ledger
  Store --> SMS
  UI --> Map
  UI --> Charts
  SW -. caches .-> UI
```

---

## Engineering Decisions & Trade-Offs

| Decision | Why |
| --- | --- |
| **Strict TypeScript + Zod validation** | Eliminates silent runtime corruption when hydrating `localStorage` or cross-tab `BroadcastChannel` payloads. |
| **Pure `useReducer` state core** | Fixes React 19 `StrictMode` double-invocation purity bugs found in v1 where side effects ran inside state updaters. |
| **Direct `leaflet` wrapper + free OpenStreetMap tiles** | Avoids `react-leaflet` React 19 peer dependency conflicts and prevents paid map API key expiration traps on live portfolio demos. |
| **Synchronous FIPS 180-4 SHA-256** | Works identically offline, in non-HTTPS local previews, and in unit tests — verified directly against NIST SHA-256 test vectors. |
| **Manual Vite chunk splitting + `React.lazy`** | Keeps initial entry lightweight by splitting `leaflet`, `recharts`, `lucide-react`, `qrcode`, and `zod` into independent cached chunks. |

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Full quality gate (typecheck + lint + test + build)
npm run verify
```

### Individual Scripts
| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Fast linting via `oxlint` |
| `npm test` | Vitest + React Testing Library suite |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build locally |

### Environment Variables
No secrets or paid API keys are required. See [`.env.example`](.env.example) for optional public tile URL overrides.

---

## Disclaimer
Emergency dispatch flows, SMS telemetry relays, and incident records are **simulated locally for demonstration purposes**. No real emergency calls (`112`, `110`, `119`, `108`) are placed.

## License
MIT © [MOHAMMAD-SAMEER-A](https://github.com/MOHAMMAD-SAMEER-A)
