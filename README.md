<div align="center">

# DropLink

### Move files between devices, instantly.

Create a private link, scan its QR code on another device, and share files right from your browser.
No account or app installation required.

<p>
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white" alt="Node.js 22" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white" alt="Docker Compose" />
  <img src="https://img.shields.io/badge/Status-In%20development-orange" alt="In development" />
</p>

<a href="#quick-start">Quick start</a> ·
<a href="#features">Features</a> ·
<a href="#architecture">Architecture</a> ·
<a href="#development">Development</a>

</div>

<p align="center">
  <img src="Screenshots/Home.png" alt="DropLink homepage in dark mode" width="100%" />
</p>

## What is DropLink?

DropLink is a browser-based file-sharing app for moving files between your own devices or sharing them with someone else. Create a link, share it or scan its QR code, then upload and download through a clean, responsive interface.

> **Privacy note:** This version uploads files to the DropLink server for temporary storage; transfers are not peer-to-peer. Files expire one hour after upload by default. Anyone with a share link can access its files, and downloaded copies cannot be remotely revoked.

## Features

| | |
|---|---|
| **Share by link or QR** | Create a share and open it on another phone, tablet, or computer. |
| **No account required** | Start sharing directly from the browser. |
| **Upload progress** | See progress while files upload, with the option to cancel. |
| **Automatic expiry** | Files expire after 60 minutes by default and are removed from server storage. |
| **Owner controls** | The share owner can upload and delete files. |
| **Operational endpoints** | Health, readiness, and Prometheus metrics endpoints are available on the server. |

Supported file types, upload limits, storage limits, and expiry are configurable by the server.

## Architecture

```mermaid
flowchart LR
    Browser[Browser: React + Vite] -->|HTTP / API| Proxy[Nginx]
    Proxy -->|/api| API[Express API]
    API --> Metadata[(MongoDB metadata)]
    API --> Files[(Temporary file storage)]
```

In Docker Compose, Nginx serves the frontend and proxies API requests to Express. MongoDB stores share and file metadata; uploaded file contents are stored on the server's file volume.

### Live deployment

| Component | Hosting | URL / configuration |
|---|---|---|
| Frontend | [Vercel](https://vercel.com/) | [droplink11x.vercel.app](https://droplink11x.vercel.app) |
| Backend API | [Render](https://render.com/) | [droplink-backend-vrss.onrender.com](https://droplink-backend-vrss.onrender.com) |
| Database | [MongoDB Atlas](https://www.mongodb.com/atlas/database) | Connection string is supplied to Render through the `MONGODB_URI` environment variable. |

The deployed frontend sends API requests directly to the Render backend. Vercel's `VITE_API_URL` is set to `https://droplink-backend-vrss.onrender.com`. The backend allows both `http://localhost:5173` and `https://droplink11x.vercel.app`; `CLIENT_ORIGIN` can add environment-specific origins. Keep the Atlas connection string private and configure it only in Render.

For Vercel deployments, set the project **Root Directory** to `client`, where [`vercel.json`](client/vercel.json) rewrites `/s/:shareId` to `/index.html`. This lets generated share links open directly and continue working after a browser refresh.

### Stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | Node.js 22, Express, Mongoose |
| Realtime foundation | Socket.IO |
| Data and files | MongoDB, temporary disk storage |
| Local deployment | Docker, Docker Compose, Nginx |
| Tests | Vitest, Supertest |

## Quick start

### Run the full app with Docker Compose

**Prerequisites:** Docker Desktop with Docker Compose, and port `8088` available.

```bash
git clone https://github.com/shikhar11x/DropLink.git
cd DropLink
docker compose -f docker/docker-compose.yml up -d --build
```

Open **[http://localhost:8088](http://localhost:8088)**. Compose starts the frontend, API, and MongoDB. To check service health:

```bash
docker compose -f docker/docker-compose.yml ps
docker compose -f docker/docker-compose.yml logs -f
```

Stop the app with:

```bash
docker compose -f docker/docker-compose.yml down
```

To use a different frontend port in PowerShell:

```powershell
$env:CLIENT_PORT = "9090"
docker compose -f docker/docker-compose.yml up -d --build
```

The app will then be available at `http://localhost:9090`. Use `docker compose ... down -v` only when you also intend to delete the local MongoDB and file-storage volumes.

## Development

For local frontend/backend development, run MongoDB with Docker and start the API and Vite in separate terminals. Run these commands from the repository root.

**Terminal 1 — MongoDB**

```bash
docker compose -f docker/docker-compose.yml up -d mongo
```

**Terminal 2 — API (PowerShell)**

```powershell
cd server
npm ci
$env:PORT = "4100"
npm run dev
```

The frontend connects directly to the API origin configured by `VITE_API_URL`. MongoDB should be reachable at `mongodb://127.0.0.1:27017/droplink` (the server's default connection string).

**Terminal 3 — Frontend**

```powershell
cd client
Copy-Item .env.example .env.local
npm ci
npm run dev
```

The example config points to `http://localhost:4100`. For another backend, set `VITE_API_URL` to that backend's origin in `.env.local`.

Open **[http://localhost:5173](http://localhost:5173)**. The frontend sends API requests to the origin configured by `VITE_API_URL`.

### Tests and production build

Run the backend tests:

```bash
cd server
npm test
```

Build the frontend:

```bash
cd client
npm run build
```

## API and health endpoints

These endpoints are served by the API. In local development, use port `4100`.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/shares` | Create a share link |
| `GET` | `/api/shares/:shareId` | Read share and file status |
| `POST` | `/api/shares/:shareId/files` | Upload a file (owner token required) |
| `GET` | `/api/shares/:shareId/files/:fileId/download` | Download a file |
| `DELETE` | `/api/shares/:shareId/files/:fileId` | Delete a file (owner token required) |
| `GET` | `/healthz` | Liveness check |
| `GET` | `/readyz` | Readiness check, including MongoDB |
| `GET` | `/metrics` | Prometheus metrics |

## Configuration

Docker Compose supplies sensible local defaults. Set environment variables before starting Compose to override them.

| Variable | Default | Description |
|---|---:|---|
| `CLIENT_PORT` | `8088` | Host port for the frontend |
| `FILE_TTL_MINUTES` | `60` | File lifetime after upload |
| `MAX_UPLOAD_MB` | `100` | Maximum size of one upload |
| `MAX_STORAGE_MB` | `2048` | Maximum active file storage |
| `CLIENT_ORIGIN` | `http://localhost:5173,https://droplink11x.vercel.app` | Additional comma-separated origins allowed by CORS |
| `MONGODB_URI` | Compose: `mongodb://mongo:27017/droplink` | MongoDB connection string |

For local API development, set `PORT=4100` and configure the frontend's `VITE_API_URL` to `http://localhost:4100`. Never commit real credentials or secret values.

## Project layout

```text
client/       React application
server/       Express API, services, and tests
docker/       Dockerfiles, Compose, and Nginx configuration
scripts/      Development and demo scripts
Screenshots/  Application screenshots
```

## Security and limitations

- Share links are access links: only share them with people who should be able to access the files.
- The owner token protects upload and delete actions; keep access to the browser that created the share.
- Files are stored on the server temporarily. This app does not currently provide end-to-end encryption or peer-to-peer transfer.
- Use HTTPS when exposing an instance beyond your trusted local network.

## Roadmap

- Peer-to-peer transfers using WebRTC.
- Expanded automated delivery and deployment workflows.
- More observability and deployment documentation.

## Author

**Shikhar Bajpai** · B.Tech, Computer Science Engineering<br />
[GitHub: shikhar11x/DropLink](https://github.com/shikhar11x/DropLink)

<p align="center"><strong>DropLink — Share without the setup.</strong></p>
