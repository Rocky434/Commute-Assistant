# CLAUDE.md

This file provides guidance for working with code in this repository.

---

## Project Overview

Commute assistant app that lets users configure multi-leg routes and view real-time data:

- 🚲 YouBike (rent / return availability + map selection)
- 🚆 Taiwan Railways (TRA) schedules + delays
- 🌤️ Weather and probability of precipitation

Each route consists of multiple legs (YouBike or train). The app focuses on real-time commuting decisions.

---

## Tech Stack

### Frontend

- React (Vite + TypeScript)
- Tailwind CSS
- Zustand (state management)
- Google Maps JavaScript API
- @react-google-maps/api

### Backend

- Python 3 + FastAPI (async)
- httpx (async HTTP client)
- asyncio
- pydantic-settings

### External APIs

- TDX (TRA timetable + delay)
- YouBike API
  https://tcgbusfs.blob.core.windows.net/blobyoubike/YouBikeTP.json
- Open-Meteo (weather)

---

## Development Commands

```bash
# Backend
cd backend
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 3001

# Production backend
gunicorn app.main:app \
  --worker-class uvicorn.workers.UvicornWorker \
  --workers 4 \
  --bind 0.0.0.0:3001

# Frontend
cd commute-app
npm install
npm run dev

# Build frontend
npm run build

# Lint
npm run lint
```

---

## Architecture

### Frontend Structure

- `components/` → UI components (Map, Widgets, Cards)
- `hooks/` → data fetching (train, YouBike, weather, geolocation)
- `services/` → API clients
- `store/` → Zustand (persisted routes)
- `types/` → shared types

### Backend Structure

- `routers/` → API endpoints (`/trains`, `/youbike`, `/weather`)
- `services/` → external API integration
- `cache.py` → async TTL cache (per-key lock)
- `config.py` → environment validation

---

## Map Implementation

The application renders maps using Google Maps.

### Goals

- Display YouBike stations as interactive markers
- Show real-time availability on click
- Keep interactions smooth and responsive

---

### Marker Rendering

Each YouBike station is displayed as a marker:

- Position: latitude / longitude
- Marker color based on availability:
  - Green → more than 5 bikes or slots
  - Yellow → 1 to 5
  - Red → 0

---

### Info Window (Station Details)

Clicking a marker opens an info window with:

- Station name
- Available bikes
- Available parking spaces
- Distance (if user location available)

Example:

```
Taipei Main Station
🚲 Bikes: 12
🅿️ Slots: 5
```

---

### Performance Rules

- Avoid re-rendering all markers on every update
- Use memoization for marker lists
- Only update markers when data changes
- Keep map component isolated from unrelated state
- Ensure map interactions never block UI

---

### Data Flow

- Frontend fetches from backend:
  - `/api/youbike`

- Backend responsibilities:
  - Merge station + availability data
  - Handle caching
  - Prevent duplicate external API calls

Frontend must NOT call external APIs directly.

---

### Refresh Strategy

- Default polling interval: 20 seconds
- Reduce frequency when:
  - tab is inactive
  - map is not visible

---

### API Key Management

- Store Google Maps API key in environment variables
- Restrict key usage:
  - HTTP referrer restrictions
  - quota limits

---

### Constraints

- Do not cache Google Maps tiles or map data
- Always render YouBike data on top of the map
- Do not imply official partnership with map or data providers

---

## Key Features

### 🚲 YouBike

- Mode: `rent` / `return`
- Nearby station list (distance-based)
- Map selection via Google Maps
- Marker color by availability
- Click marker to view station details
- Refresh interval: 20s

---

### 🚆 Train

- Direction: `northbound` / `southbound`
- Auto-detect nearest station (via geolocation)
- Station search (autocomplete)
- Filter destination by direction
- Shows next trains (within 2 hours)

---

### 🌤️ Weather

- Based on route location
- Cached for 10 minutes

---

## Backend API

```
GET /api/trains?from=&to=
GET /api/trains/nearest?lat=&lng=

GET /api/youbike?lat=&lng=
GET /api/youbike/nearby?lat=&lng=&radius=

GET /api/weather?lat=&lng=

GET /api/health
```

---

## Caching Strategy

- In-memory async TTL cache
- Per-key lock to prevent duplicate requests

| Key              | TTL            |
| ---------------- | -------------- |
| tdx:token        | ~1h            |
| timetable        | until midnight |
| live_delay       | 5 min          |
| youbike stations | 5 min          |
| youbike parking  | 5 min          |
| weather          | 10 min         |

---

## Developer Guidelines

- Use async/await in all backend code
- Never call TDX directly from frontend
- Always merge YouBike station + availability data
- Train delay must be merged with timetable
- Avoid duplicate external API calls (respect cache)
- Prefer reusable hooks in frontend
- Keep map logic modular and isolated

---

## Future Improvements

- Redis cache (replace in-memory)
- WebSocket for live updates
- Route optimization (fastest path)
- Push notifications (delay alerts)
- Marker clustering for performance
- PWA offline support
