# Parking Spot Finder

A mobile-friendly parking management app built with Spring Boot. It includes:

- A live parking map with `AVAILABLE`, `OCCUPIED`, `BLOCKED`, and `RESERVED` spots
- A Google-Maps-style Option A view with satellite/street basemaps, zoom, pan, and clickable lot overlays
- An Option B immersive lot scene with dedicated `2D Lot` and `3D Lot` viewing modes
- Lot-level utilization stats and recommended next available spot
- Admin controls to create lots and update spot statuses
- REST endpoints under `/api/*` for future mobile apps or display boards

## Run locally

From the backend folder:

```bash
./mvnw -o -DskipTests package
java -jar target/parking-spot-finder-0.0.1-SNAPSHOT.jar
```

Then open:

- On your computer: `http://localhost:8080`
- On your phone, on the same Wi-Fi: `http://192.168.1.111:8080`

## API overview

- `GET /api/dashboard`
- `GET /api/lots`
- `GET /api/lots/{id}`
- `GET /api/spot-statuses`
- `POST /api/admin/lots`
- `PATCH /api/admin/spots/{id}/status`

## Notes

- The default database is embedded H2, so the app runs without Docker.
- If you want PostgreSQL later, override the Spring datasource environment variables.
- The UI auto-refreshes every 15 seconds to simulate live updates until WebSockets are added.
- The map uses Leaflet plus online tile/CDN assets, so the device opening the app needs internet access for basemap tiles.
- Current retail lots are seeded demo locations with in-app live status updates; they are not direct sensor feeds from Walmart, Target, Aldi, Food Lion, or AMC.
