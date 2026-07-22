# ZEU — Real-Time Order Tracking System ⚡

A portfolio-ready, high-performance client frontend for real-time delivery order tracking, modeled after high-scale quick-commerce platforms like **ZEU / Blinkit / Swiggy / Zepto**.

Designed to handle **~10,000 concurrent active orders** across a city with maximum data efficiency, battery optimization, and resilience to mobile network drops.

---

## 🏗️ Architecture & Core System Design Decisions

### 1. Sockets over Polling (Micro-deltas)
- **Problem**: Polling `GET /orders/:id` every 2–4 seconds for 10,000 active orders places massive HTTP header overhead on the API gateway and drains mobile batteries.
- **Solution**: Sockets are used exclusively for push updates. After initial load, the WebSocket channel only carries tiny delta payloads:
  - `{ type: "status", status: "OUT_FOR_DELIVERY", ts: 1721665200 }`
  - `{ type: "location", lat: 12.9352, lng: 77.6245, ts: 1721665205 }`

### 2. REST as the Source of Truth
- **Crucial Rule**: **Never trust socket state alone right after a reconnect.**
- **Why**: When a mobile device briefly loses connectivity (e.g., passing through a tunnel or cell tower handover), socket delta messages emitted during the offline window are lost. 
- **Pattern**: On initial mount and immediately upon socket `connect` (reconnect event), the client **must re-fetch full state via REST (`GET /orders/:id`) FIRST** before emitting `subscribe:order`.

### 3. Visual Smooth Marker Interpolation (Lerping)
- **Problem**: GPS location pings from delivery riders arrive periodically (every ~3–4 seconds). Snapping marker positions directly creates jarring teleports.
- **Solution**: The map marker uses Linear Interpolation (lerp) via `requestAnimationFrame` over the ~3–4s ping interval to smoothly glide the rider marker along coordinate deltas.

### 4. Connection Resilience & Stale Location Warning
- **Dropped Connections**: Clear UI status indicators ("Reconnecting...") rather than silently freezing or pretending a stale position is live.
- **Stale Location Warning**: If no location ping arrives for >15 seconds while status is `OUT_FOR_DELIVERY`, the UI visually flags the marker as *"Last updated X seconds ago"*.

### 5. Battery & Data Efficiency (Unsubscribing)
- **Clean Teardown**: The socket channel is immediately unsubscribed when:
  1. The order reaches `DELIVERED` status.
  2. The component/screen unmounts or is navigated away from.
  3. The page visibility state changes to hidden (app backgrounded).

---

## 🛠️ Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | **React 18 + Vite** | Fast HMR development, lightweight bundle, efficient DOM rendering |
| **Realtime** | **Socket.io-client** | Reliable WebSocket connection management with automatic fallback |
| **Mapping** | **Leaflet + OpenStreetMap** | 100% free, zero paid API token required, lightweight map canvas |
| **Icons & UI** | **Lucide React + Vanilla CSS** | Sleek consumer-grade mobile dark theme (no heavy utility bloat) |

---

## 🗺️ Step-by-Step Build Roadmap

- [x] **Step 1: Order Tracking Screen Shell**
  - REST fetch on mount (`GET /orders/:id`)
  - Status timeline (`PLACED` → `CONFIRMED` → `PACKED` → `OUT_FOR_DELIVERY` → `DELIVERED`)
  - Skeleton loading & interactive error handling card
  - Delivery partner & order items cards
  - Interactive Dev Controller toolbar
- [ ] **Step 2: Socket Connection Lifecycle** (Next)
  - Socket connect post-REST resolution
  - Emit `subscribe:order` with `order_id`
  - Event listeners for `status` and `location`
- [ ] **Step 3: Resilient Reconnect Handling**
  - Visible "Reconnecting..." offline banner
  - Strict sequence: Re-fetch REST state → Re-subscribe to socket
- [ ] **Step 4: Live Map & Smooth Rider Interpolation**
  - Leaflet map integration with destination pin & rider marker
  - ~3-4s linear coordinate interpolation
- [ ] **Step 5: Stale Location Indicator**
  - >15s location timer warning badge
- [ ] **Step 6: Battery & Efficiency Audit**
  - Selective marker layer re-rendering & unmount cleanup
- [ ] **Step 7: Standalone Socket Mock / Simulator Mode**
  - Simulated rider movement trajectory & offline toggle

---

## 🚀 How to Run Locally

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Start Development Server
```bash
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 3. Standalone Dev Controls (Step 1 Verification)
At the bottom of the screen, use the **Dev Controls** toolbar:
- Click **PLACED**, **PACKED**, **OUT_FOR_DELIVERY**, **DELIVERED** to preview status transitions.
- Click **Simulate REST Error** to test network failure & retry state.
- Click **Refetch REST** to trigger initial REST loading sequence.

---

## 💡 Quick Interview Talking Points

1. **Why Sockets over Polling?**
   > *"Polling 10,000 active clients every 3 seconds generates ~200,000 HTTP requests per minute. Sockets maintain a persistent TCP pipe carrying 50-byte JSON deltas only when rider coordinates change."*

2. **Why fetch REST on reconnect before re-subscribing?**
   > *"If a user drives through a tunnel for 30 seconds, socket delta pings emitted during that period are lost. Re-fetching full state via REST resets the baseline ground truth before re-joining the socket room."*

3. **Why Map Interpolation over raw pings?**
   > *"Raw pings every 4 seconds look like teleports. Interpolating intermediate points via requestAnimationFrame over 4,000ms creates a smooth 60fps rider animation without burdening the backend with high-frequency pings."*
