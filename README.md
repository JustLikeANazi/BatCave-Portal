# 🦇 BatCave Workspace

> **"The night is dark, but your data is safe."**
> A personal productivity command center built for those who work in the shadows.

![Version](https://img.shields.io/badge/version-9.6-f5c518)
![Docker](https://img.shields.io/badge/Docker-Ready-blue)
![React](https://img.shields.io/badge/React-18-61dafb)
![Node](https://img.shields.io/badge/Node.js-22-green)

## 🚀 Features

- **📊 Dashboard**: Overview of tasks, work, money, and system health.
- **📅 Calendar**: Unified view of all tasks, transactions, and journal entries.
- **📝 Notes & Journal**: Markdown supported writing with daily mood tracking.
- **✅ Tasks & Work Tasks**: Personal recurring tasks and Jira-style Kanban work tracking.
- **💰 Money**: Income/expense tracking with monthly analytics and charts.
- **🎓 Learning Portal**: Track courses (Labs & Books) with progress bars.
- **📁 Materials**: Google Drive-style file management with categories and drag-drop.
- **💾 Backups**: Full data management with safety-restore features.
- **📱 PWA Ready**: Installable on mobile and desktop.
- **🌙 Bat-Theme**: Dark mode UI optimized for the Batcave.

## 🛠 Tech Stack

- **Frontend**: React, Vite, TailwindCSS, Recharts, React-Markdown
- **Backend**: Node.js, Express, Multer
- **Database**: JSON File-based (Atomic writes, Zero-config)
- **Infrastructure**: Docker, Docker Compose

## 🏁 Quick Start (Deployment)

1. **Clone the repository:**
   git clone https://github.com/JustLikeANazi/BatCave-Portal.git
   cd BatCave-Portal

2. **Create the `.env` file** (Required, as it contains secrets):
   cat > .env <<ENV
   PORT=8080
   AUTH_USER=admin
   AUTH_PASSWORD=YourStrongPassword
   AUTH_SECRET=$(openssl rand -hex 32)
   ENV

3. **Run with Docker:**
   docker compose up -d --build

4. **Access the portal:**
   Open http://localhost:8080 in your browser.

## 📂 Data Persistence

All user data is safely stored outside the container in `/opt/my-workspace-docker/data`.
If you migrate servers, simply copy this folder to the new server.

## 🦇 License

Private & Confidential. The Batman will find you if you leak the secrets.
