# 🚀 DevOps Full Stack Deployment Platform

A mini Vercel/Netlify-style deployment platform. Connect a GitHub repo, trigger deployments, view live logs, and manage your projects — all from one dashboard.

![DevOps Platform](https://via.placeholder.com/1200x400/0f172a/f59e0b?text=DevOps+Full+Stack+Deployment+Platform)

---

## ✨ Features

- 🔗 **GitHub Integration** — Connect repos, auto-detect framework
- 🚀 **One-Click Deployments** — Trigger builds and deployments instantly
- 📋 **Live Build Logs** — Real-time streaming build output via Socket.IO
- 🌐 **Environment Variables** — Manage env vars per project
- 📊 **Deployment History** — Track every deploy with status and timestamps
- 🐳 **Docker Support** — Deploy containerized applications
- 🔄 **CI/CD Pipeline** — GitHub Actions integration
- 🌙 **Dark Theme** — Developer-friendly UI

---

## 🗂️ Project Structure

```
devops-platform/
├── backend/
│   ├── routes/          # Projects, deployments, logs API
│   ├── models/          # MongoDB schemas
│   ├── services/        # Deploy engine, GitHub service
│   └── server.js
├── frontend/
│   ├── app/
│   │   ├── dashboard/   # Overview + stats
│   │   ├── projects/    # Project list + create
│   │   └── deployments/ # Deployment history + logs
│   └── lib/
└── docker-compose.yml
```

---

## 🚀 Quick Start

```bash
cd backend && cp .env.example .env && npm install && npm run seed && npm run dev
cd frontend && cp .env.example .env.local && npm install && npm run dev
```

Or: `docker-compose up --build`

**Demo login:** dev@platform.io / dev123

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, Tailwind CSS |
| Backend | Node.js, Express, Socket.IO |
| Database | MongoDB + Mongoose |
| Real-time | Socket.IO (live build logs) |
| Auth | JWT + bcrypt |
| DevOps | Docker, Docker Compose, GitHub Actions |

---

## 📄 License

MIT © 2024
