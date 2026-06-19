# constel

<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/8f27d479-a4e6-4cf9-8484-c6d4ffec80ea" />

## Purpose

constel is a browser-based Cesium visualizer for exploring how satellite constellations connect to moving user terminals and ground infrastructure.

The project is intended to visualize and debug:

- satellite constellations in orbit
- landing stations / ground stations
- POPs (points of presence)
- airborne user terminals (for example flights)
- maritime user terminals (for example ships)
- live visual routing chains such as:
  - UT → serving satellite
  - serving satellite → relay satellite(s)
  - relay satellite(s) → landing station
  - landing station → POP

This project is currently best treated as an engineering / visualization tool rather than a production network planner.

---

## Supported environment

This project is currently tested on:

- **WSL2**
- **Ubuntu**
- **Python 3**
- a modern browser

This README is written for that environment.

---

## Current constellation support

Working:

- GPS
- Galileo
- GLONASS
- Kuiper

Not currently supported for normal use:

- **Starlink**

Starlink remains excluded from normal supported usage because upstream live access is not reliable in the current environment.

---

## Main concepts in the app

## 1. Constellations

A constellation is the selected satellite network shown on the globe.

The app loads live TLE data for the selected constellation and propagates satellite positions in real time.

Supported constellation roles in the app:

- visualize orbital motion
- inspect individual satellites
- inspect nearby ground-side candidates
- participate in UT routing chains

---

## 2. Landing stations / ground stations

Landing stations are the ground-side ingress/egress points associated with the selected constellation.

They are used for:

- visualizing ground infrastructure
- H3 spatial indexing
- candidate selection
- UT route termination on the ground side

In the current app, landing stations are shown as globe entities and can be toggled on/off.

---

## 3. POPs

POPs are terrestrial network endpoints beyond the landing station.

They are used for:

- H3 indexing
- candidate selection
- extending the route beyond the landing station
- visualizing the full chain from UT to terrestrial network edge

Current route model can render:

- landing station → POP

---

## 4. User terminals (UTs)

UTs are moving endpoints that connect through the constellation.

The app currently supports:

- airborne UTs
- maritime UTs

### Airborne UTs

Airborne UTs are modeled as route-based flights with:

- constellation-aware routing
- origin/destination base semantics
- landing-station-aware routing
- realistic time-based motion
- approximate cruise-speed behavior

### Maritime UTs

Maritime UTs are modeled as route-based vessels with:

- port-to-port routing
- constellation-aware routing context
- realistic time-based motion

---

## 5. H3 spatial indexing

The app uses `h3-js` for spatial indexing of:

- landing stations
- POPs
- UTs

H3 is used for:

- nearby-cell lookup
- candidate pruning
- debug summaries
- cell overlays

This helps reduce brute-force geographic comparisons and supports future routing logic.

---

## 6. Routing visualization

The app includes a live visual routing model.

Current route chain can include:

- UT → serving satellite
- serving satellite → relay satellite chain
- relay satellite chain → landing station
- landing station → POP

The routing layer currently includes:

- route hysteresis / stickiness
- feasibility checks
- scored relay-chain selection
- runtime route metrics

This is a visualization-oriented routing model, not a full production pathfinding engine.

---

## Features currently available

- live constellation loading
- Cesium globe visualization
- landing station overlays
- POP indexing and candidate selection
- airborne and maritime UT routing
- live UT → satellite → relay → landing → POP links
- H3-based spatial indexing
- H3 candidate overlays
- H3 cell polygon overlays
- H3 debug panel
- lightweight validation harness in the UI

---

## Requirements

For the currently supported environment, you only need:

- Python 3
- a modern browser
- internet access for live constellation data and browser-loaded CDN modules

No `npm install` is required.

No build step is required.

---

## Quick start

From WSL2 Ubuntu:

```bash
cd /home/rs5420/workspace/constel
python3 -m http.server 8000
```

Then open in your browser:

```text
http://localhost:8000
```

If your browser caches old JavaScript aggressively, use a hard refresh:

- Linux/Windows: `Ctrl+Shift+R`

---

## Run instructions

## Start the frontend

From the repository root:

```bash
cd /home/rs5420/workspace/constel
python3 -m http.server 8000
```

Open:

```text
http://localhost:8000
```

That is the normal supported run path.

---

## Optional Starlink proxy

A local proxy file exists in the repo:

- `tle_proxy.py`

However, because Starlink is **not currently supported for normal use**, this proxy should be treated as experimental / developer-only.

If needed for experimentation:

```bash
cd /home/rs5420/workspace/constel
python3 tle_proxy.py
```

Proxy URL:

```text
http://localhost:8010
```

Again: this is **not part of the normal supported run path**.

---

## How to use the app

## 1. Select a constellation

Use the **Select Constellation** dropdown and click **Generate Constellation**.

Recommended supported choices:

- GPS
- Galileo
- GLONASS
- Kuiper

---

## 2. Show landing stations

Use **Show Landing Stations** to display landing stations for the selected constellation.

---

## 3. Show UTs

Use **Show UTs** to display airborne and maritime UTs.

Once enabled:

- UTs move in real time
- airborne UTs follow route-based motion
- maritime UTs follow route-based motion

---

## 4. Show live links

Use **Hide Links / Show Links** to control live route visualization.

When enabled, the app renders:

- UT → serving satellite
- serving satellite → relay satellite chain
- relay chain → landing station
- landing station → POP

---

## 5. Show H3 overlays

Use **Hide H3 Overlay / Show H3 Overlay** to control candidate overlays.

These overlays show:

- selected source marker
- candidate markers
- source-to-candidate lines

---

## 6. Show H3 cells

Use **Show H3 Cells / Hide H3 Cells** to render H3 polygon overlays.

These visualize indexed H3 cells for:

- landing stations
- POPs
- UTs

---

## 7. Use the H3 debug panel

The **H3 Debug** panel shows runtime information such as:

- selected constellation
- H3 resolutions
- indexed counts
- top H3 cells
- max-distance thresholds
- active routed UTs
- average hop count
- route metrics

---

## 8. Run validation

Use **Run Validation** in the H3 Debug section to run lightweight validation checks.

Current validation covers:

- spatial index behavior
- candidate layer behavior

Results are shown directly in the debug panel.

---

## Runtime behavior notes

### Satellite motion

Satellite motion is driven by live TLE propagation and is intended to be realistic.

### UT motion

UT motion is time-based rather than frame-based.

Approximate target speeds:

- airborne UTs: realistic cruise-speed style motion
- maritime UTs: realistic vessel-speed style motion

### Route stability

The routing layer includes route hysteresis / stickiness to reduce rapid route flapping.

### Feasibility checks

The routing layer includes basic feasibility checks for:

- UT ↔ satellite
- satellite ↔ satellite
- satellite ↔ landing station

These checks use:

- distance thresholds
- elevation-angle checks
- Earth-occlusion approximations

---

## Troubleshooting

### 1. `python: command not found`

Use:

```bash
python3 -m http.server 8000
```

### 2. Browser still shows old behavior

Hard refresh the page:

- `Ctrl+Shift+R`

### 3. `favicon.ico` 404 in the server log

This is harmless and can be ignored.

### 4. Starlink fails to load

This is expected.

Starlink is not currently part of the normal supported usage path.

### 5. Globe imagery issues

Cesium Ion is not required for basic operation.

The app falls back to OpenStreetMap imagery when no Ion token is configured.

---

## Developer-oriented files in this repo

These files are useful for engineering work and are intentionally kept in the repo:

- `h3/`
- `.qodo/`
- `coverage/`
- `h3-enhancer.md`
- `h3-benchmark.md`
- `validationHarness.js`

They are not required for the normal user run path.

---

## Summary

This project is currently intended to be run on **WSL2 + Ubuntu** with **Python 3** and a browser.

Normal supported usage is:

```bash
cd /home/rs5420/workspace/constel
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

Supported constellations for normal use:

- GPS
- Galileo
- GLONASS
- Kuiper

Starlink is currently excluded from normal supported usage.

---

## Example visualization

The image below shows the full **Kuiper** constellation with landing stations and user terminals rendered in real time.

![Kuiper constellation with landing stations and UTs in real time](./assets/images/constel.png)
