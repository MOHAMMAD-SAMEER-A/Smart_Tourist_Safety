# Smart_Tourist_Safety (`GEMINI.md`)

Workspace engineering guide for **KAVACH Global / Smart Tourist Safety & Travel Risk Intelligence Platform**.

## Architecture & Directory Map

```text
src/
├── components/ui/            # Reusable accessible primitives (Badge, ErrorBoundary, Toast, ThemeToggle, Skeleton)
├── data/
│   ├── destinations.ts       # Regional presets (Madurai, Ooty/Kodaikanal, Goa, Manali, Tokyo, Paris)
│   └── i18n.ts               # Multilingual UI labels & emergency phrasebook (EN, TA, HI)
├── features/
│   ├── blockchain/           # Pure-TS FIPS 180-4 SHA-256, DID generator, hash-chain ledger, verifier & AuditInspector
│   ├── command-center/       # Authority dashboard (incident triage, SLA timers, geofence manager, Recharts analytics)
│   ├── map/                  # Leaflet interactive geofencing & risk map + browser Geolocation API fallback
│   ├── offline/              # Sub-40 char SMS telemetry packer/unpacker, SW registration & OfflineBanner
│   ├── sos/                  # Hold / 3s cancelable SOS countdown, shareable incident card & check-in dead-man timer
│   ├── state/                # Pure useReducer store, Zod schemas, localStorage persistence & BroadcastChannel sync
│   └── tourist/              # Mobile-first Tourist Companion View & Split-Screen preview frame
├── hooks/                    # Shared hooks (useOnlineStatus, useGeolocation, useTheme, useToast)
├── lib/                      # Pure math/domain helpers (geoFence, riskEngine, ids, format, cn)
├── types/                    # Strict TypeScript domain contracts
├── App.tsx                   # Dual-persona shell with ErrorBoundary, Suspense & Split-Screen Demo toggle
├── index.css                 # Theme CSS variables (Dark Slate Glassmorphic / High-Contrast Light) + Leaflet overrides
└── main.tsx                  # React 19 entry point + PWA service worker registration
```

## TypeScript & Code Conventions

- **Strict mode mandatory**: `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true`, `"noFallthroughCasesInSwitch": true`.
- **Zero `any` escapes**: Validate external/persisted data (`localStorage`, `BroadcastChannel`, SMS strings) with `zod`.
- **Pure state transitions**: Keep `SafetyContext` reducer side-effect free (compatible with React 19 `StrictMode` double-invocation).
- **No secrets in `VITE_*` variables**: All client presets and open-source map tiles must work without API keys or login walls.
- **No dead UI**: Every button, toggle, preset, SOS control, and ledger verifier must transition real state and emit toast feedback.
- **Accessibility**: WCAG AA contrast in both themes, semantic HTML, visible focus rings, `aria-label` on icon/map/SOS controls, and reduced-motion support.

## Commands

- `npm run dev` — Start Vite development server
- `npm run build` — Production build with manual chunk splitting (`dist/`)
- `npm run preview` — Serve production build locally
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — `oxlint` (must report 0 errors)
- `npm test` — Run Vitest test suite once (`vitest run`)
- `npm run test:watch` — Run Vitest in watch mode
- `npm audit` — Verify 0 critical and 0 high vulnerabilities

## Definition of Done

1. `npm audit` reports 0 critical and 0 high vulnerabilities.
2. `npm run typecheck` passes with 0 errors.
3. `npm run lint` passes with 0 errors (target 0 warnings).
4. `npm test` passes 100%.
5. `npm run build` completes cleanly with reasonable split chunks.
6. Both Desktop (`1440px`) and Mobile (`390px`) viewports verified in browser with zero console errors.
7. Screenshots stored in `docs/screenshots/` and linked in `README.md`.
