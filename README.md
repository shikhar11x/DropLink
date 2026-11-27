# DropLink – Instant Cross-Device File Sharing Platform

<p align="center">
  <strong>Share files. Connect devices. Transfer instantly.</strong>
</p>

<p align="center">
  A modern browser-based file-sharing platform designed to make transferring files between devices simple, fast, and secure.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Project-DropLink-6366f1?style=for-the-badge" alt="DropLink" />
  <img src="https://img.shields.io/badge/Status-In%20Development-orange?style=for-the-badge" alt="In Development" />
  <img src="https://img.shields.io/badge/Platform-Web-blue?style=for-the-badge" alt="Web Platform" />
</p>

---

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Project Objectives](#project-objectives)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Docker Setup](#docker-setup)
- [API and Monitoring Endpoints](#api-and-monitoring-endpoints)
- [DevOps and CI/CD Roadmap](#devops-and-cicd-roadmap)
- [Security](#security)
- [Testing](#testing)
- [Current Development Status](#current-development-status)
- [Future Enhancements](#future-enhancements)
- [Contributing](#contributing)
- [Author](#author)

---

## Overview

**DropLink** is a browser-based, cross-device file-sharing application inspired by platforms such as Snapdrop, PairDrop, and Apple AirDrop.

It aims to allow users to transfer photos, videos, documents, and other files between devices without installing additional software.

The long-term goal is to provide a seamless peer-to-peer file-sharing experience using WebRTC, with Socket.IO handling real-time communication and connection signaling.

DropLink is also being developed as an end-to-end **DevOps and Automation project**, integrating containerization, CI/CD, Kubernetes orchestration, infrastructure automation, monitoring, logging, and security practices.

## Problem Statement

Transferring files between different devices often requires cables, messaging applications, cloud storage services, or third-party platforms.

These methods can introduce unnecessary steps, storage dependencies, file-size limitations, and privacy concerns.

DropLink aims to simplify this process by providing a unified browser-based platform where devices can discover each other and exchange files through a simple interface.

## Project Objectives

- Enable convenient file sharing between different devices.
- Build a responsive and modern web interface.
- Implement real-time device communication.
- Develop peer-to-peer transfers using WebRTC.
- Use Socket.IO for real-time signaling and communication.
- Store file metadata separately from file contents.
- Containerize application services using Docker.
- Automate application delivery through CI/CD.
- Deploy and manage workloads using Kubernetes.
- Implement monitoring, centralized logging, and security scanning.
- Establish reliable deployment, rollback, and recovery workflows.

## Key Features

### Planned Product Features

| Feature | Description |
|---|---|
| Cross-device sharing | Share files between supported devices |
| Device discovery | Identify connected devices in a sharing session |
| Room-based sharing | Create private sharing rooms |
| QR code sharing | Join a room by scanning a QR code |
| Drag and drop | Easily select and upload multiple files |
| File acceptance | Allow receivers to accept or reject incoming transfers |
| Peer-to-peer transfer | Transfer file data through WebRTC |
| Transfer progress | Display progress, speed, and estimated time |
| Multiple file support | Share multiple files in a session |
| Responsive UI | Support desktop, tablet, and mobile screens |

*These are target product capabilities; individual features should be marked complete only after implementation and testing.*

## System Architecture

### Current Foundation Architecture

The current development foundation uses a client-server architecture for application access and file handling.

```mermaid
flowchart TD
    A[User Browser] --> B[React Frontend]
    B --> C[Nginx / Web Server]
    C --> D[Express Backend]
    D --> E[MongoDB]
    D --> F[Temporary File Storage]
```

### Target Peer-to-Peer Architecture

The intended final transfer architecture uses WebRTC for direct browser-to-browser file transfer.

```mermaid
flowchart TD
    A[Sender Device] --> B[DropLink Application]
    C[Receiver Device] --> D[DropLink Application]
    B <--> E[Socket.IO Signaling Server]
    D <--> E
    B <--> F[WebRTC Data Channel]
    F <--> D
    E <--> G[MongoDB Metadata]
```

**Architecture principle:** Socket.IO is intended for signaling and coordination, while WebRTC DataChannels carry file data directly between peers. STUN/TURN services support connection establishment where required.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Routing | React Router |
| Real-time communication | Socket.IO |
| Peer-to-peer communication | WebRTC |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Containerization | Docker, Docker Compose |
| CI/CD | Jenkins |
| Code Quality | SonarQube |
| Security Scanning | Gitleaks, Trivy |
| Orchestration | Kubernetes, Minikube |
| Deployment | Helm |
| Infrastructure Automation | Terraform, Ansible |
| Monitoring | Prometheus, Grafana |
| Logging | Loki |
| Alerting | Alertmanager |
| Version Control | Git, GitHub |

## Project Structure

The repository is organized to support application development and the DevOps lifecycle.

```text
DropLink/
│
├── client/                 # React frontend
├── server/                 # Node.js and Express backend
│
├── docker/                 # Dockerfiles and Compose configuration
├── jenkins/                # CI/CD pipeline configuration
├── kubernetes/             # Kubernetes manifests
├── helm/                   # Helm charts
│
├── terraform/              # Infrastructure as Code
├── ansible/                # Configuration automation
│
├── monitoring/             # Prometheus and Grafana configuration
├── logging/                # Centralized logging configuration
├── security/               # Security and scanning configuration
│
├── scripts/                # Automation scripts
├── docs/                   # Technical documentation
├── screenshots/            # Project screenshots
├── reports/                # Testing and project reports
│
├── .gitignore
└── README.md
```

*The structure represents the intended repository organization. Directories and files should be added as their respective components are implemented.*

## Getting Started

### Prerequisites

Install the following tools before running the project:

- Node.js and npm
- Git
- Docker Desktop
- MongoDB or Docker-based MongoDB service

### 1. Clone the Repository

```bash
git clone https://github.com/shikhar11x/DropLink.git
```

### 2. Navigate to the Project

```bash
cd DropLink
```

### 3. Configure Environment Variables

Create environment files using the project's environment examples, if available.

Typical configuration categories include:

- Application environment
- Server port
- MongoDB connection string
- Client origin and CORS configuration
- File storage and upload limits
- Session and security settings

Never commit real credentials, API keys, or secrets to GitHub.

### 4. Install Dependencies

Install frontend and backend dependencies from their respective directories:

```bash
cd client
npm install
```

```bash
cd ../server
npm install
```

### 5. Run the Application

Use the development scripts defined in each package's `package.json`.

For example:

```bash
npm run dev
```

Run the frontend and backend using their respective development commands.

## Docker Setup

DropLink's containerized development environment is designed to run the frontend, backend, and MongoDB as separate services.

### Validate Docker Compose Configuration

```bash
docker compose -f docker/docker-compose.yml config
```

### Build and Start Services

```bash
docker compose -f docker/docker-compose.yml up -d --build
```

### Check Running Containers

```bash
docker compose -f docker/docker-compose.yml ps
```

### View Application Logs

```bash
docker compose -f docker/docker-compose.yml logs -f
```

### Stop Services

```bash
docker compose -f docker/docker-compose.yml down
```

To remove volumes as well, use `down -v` only when you intentionally want to delete persisted local data.

## API and Monitoring Endpoints

The backend foundation is intended to expose operational endpoints such as:

| Endpoint | Purpose |
|---|---|
| `/healthz` | Application health check |
| `/readyz` | Readiness check |
| `/metrics` | Prometheus metrics |

Example:

```bash
curl http://localhost:<API_PORT>/healthz
```

```bash
curl http://localhost:<API_PORT>/readyz
```

```bash
curl http://localhost:<API_PORT>/metrics
```

Replace `<API_PORT>` with the backend port configured in your environment.

## DevOps and CI/CD Roadmap

A major objective of DropLink is to automate the complete software delivery lifecycle.

### Target CI/CD Pipeline

```mermaid
flowchart TD
    A[Developer Pushes Code] --> B[GitHub Repository]
    B --> C[Jenkins Pipeline]
    C --> D[Dependency Installation]
    D --> E[Automated Tests]
    E --> F[SonarQube Analysis]
    F --> G[Gitleaks Scan]
    G --> H[Trivy Scan]
    H --> I[Docker Build]
    I --> J[Container Registry]
    J --> K[Kubernetes Deployment]
    K --> L[Helm Release]
    L --> M[Monitoring and Logging]
    M --> N[Feedback and Rollback]
```

### Planned DevOps Integrations

| Tool | Purpose |
|---|---|
| GitHub | Source code management |
| Jenkins | Continuous integration and delivery |
| SonarQube | Static code analysis |
| Gitleaks | Secret detection |
| Trivy | Container and dependency vulnerability scanning |
| Docker | Application containerization |
| Docker Hub | Container image registry |
| Kubernetes | Container orchestration |
| Helm | Kubernetes package management |
| Terraform | Infrastructure provisioning |
| Ansible | Configuration management |
| Prometheus | Metrics collection |
| Grafana | Monitoring dashboards |
| Loki | Centralized log aggregation |
| Alertmanager | Alert management |

### Advanced Deployment Strategy

The planned deployment strategy includes:

- Rolling deployments
- Blue-green deployment
- Canary releases
- Automated health checks
- Deployment rollback
- Application recovery workflows

## Security

Security is an important part of the DropLink architecture.

The project aims to incorporate:

- Input validation and sanitization.
- Secure HTTP headers.
- CORS configuration.
- API rate limiting.
- Secure file handling.
- Safe filename validation.
- Randomized room and access tokens.
- Upload size restrictions.
- Access-control validation.
- Protection against accidental secret exposure.
- Container and dependency vulnerability scanning.
- Secure handling of STUN/TURN configuration and credentials.

File contents should not be stored in MongoDB in the intended peer-to-peer architecture. MongoDB is intended for metadata and application-related records.

## Testing

Testing is performed throughout development to validate application behavior and reliability.

### Testing Areas

- Backend health and readiness checks.
- API validation.
- Database connectivity.
- File lifecycle and expiry behavior.
- Access-control checks.
- Container startup and service health.
- Application restart behavior.
- Frontend and backend integration.
- WebRTC connection and transfer testing.
- CI/CD pipeline validation.
- Kubernetes deployment and recovery testing.

Test results should be documented with actual execution logs and screenshots. Do not treat planned tests as completed results.

## Current Development Status

DropLink is under active development.

| Component | Status |
|---|---|
| Project foundation | In development |
| React/Vite frontend foundation | In development |
| Express backend foundation | In development |
| MongoDB metadata integration | Foundation in progress |
| Docker Compose environment | Reported as locally tested |
| Health and readiness endpoints | Reported as implemented |
| Structured logging and metrics | Foundation reported |
| Temporary file lifecycle | Reported tests available |
| Room-based device discovery | Planned / to verify |
| QR code sharing | Planned |
| Socket.IO signaling | Planned / to verify |
| WebRTC peer-to-peer transfer | Planned |
| Jenkins CI/CD | Planned |
| SonarQube and security scans | Planned |
| Kubernetes and Helm | Planned |
| Terraform and Ansible | Planned |
| Prometheus and Grafana dashboards | Planned |
| Loki and Alertmanager | Planned |
| Canary and blue-green deployments | Planned |

Update this table as features are implemented and verified in the repository.

## Future Enhancements

- Complete peer-to-peer file transfer using WebRTC.
- Improve device discovery and room management.
- Add QR-based room joining.
- Improve transfer reliability for large files.
- Add STUN/TURN configuration for difficult network environments.
- Implement automated CI/CD with Jenkins.
- Introduce Kubernetes-based deployment.
- Add centralized monitoring and logging.
- Implement advanced deployment strategies.
- Improve automated testing and recovery procedures.

## Contributing

Contributions, suggestions, and improvements are welcome.

To contribute:

1. Fork the repository.
2. Create a new feature branch.
3. Make your changes.
4. Test your implementation.
5. Commit your changes with a descriptive message.
6. Open a Pull Request.

```bash
git checkout -b feature/your-feature-name
git add .
git commit -m "Add: your feature description"
git push origin feature/your-feature-name
```

## Author

**Shikhar Bajpai**

B.Tech – Computer Science Engineering

**Project:** DropLink – Instant Cross-Device File Sharing Platform

**Repository:** [github.com/shikhar11x/DropLink](https://github.com/shikhar11x/DropLink)

---

<p align="center">
  Built with ❤️ as a DevOps and Automation Lab Capstone Project.
</p>

<p align="center">
  <strong>DropLink — Share Without Limits.</strong>
</p>
