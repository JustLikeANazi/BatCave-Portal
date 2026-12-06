# 🏢 Wayne Enterprise Portal

> **"It's not who I am underneath, but what I do that defines me."**
> A secure, internal productivity portal built to manage your empire.

![Version](https://img.shields.io/badge/version-12.0-00a8ff)
![Docker](https://img.shields.io/badge/Docker-Ready-blue)
![React](https://img.shields.io/badge/React-18-61dafb)
![Node](https://img.shields.io/badge/Node.js-22-green)

## 🚀 Core Modules

- **📊 Dashboard**: Central command center with system health, quick actions, and daily wisdom.
- **🎯 Habits Tracker**: Build discipline and track your daily streaks.
- **🎮 Entertainment Hub**: Track Movies, TV Series, Anime, and Games with a 5-star rating system.
- **💰 Finance & Budgets**: Income/expense tracking, monthly analytics, and strict budget limits.
- **🎓 Learning Portal**: Track courses, labs, books, YouTube/KodeKloud resources, and flashcards.
- **📅 Calendar**: Unified view of all tasks, transactions, and journal entries.
- **📝 Notes & Journal**: Markdown-supported writing with daily mood tracking.
- **✅ Tasks & Projects**: Personal recurring tasks and Jira-style Kanban board.
- **📁 Assets**: Google Drive-style file management with categories and drag-drop.
- **💾 Daily Backups**: Full snapshot backups with safety-restore features.

## 🎮 Gamification (The Wayne Way)

- **XP & Leveling**: Earn XP for completing tasks, writing journals, and maintaining habits. Level up from *Intern* to *CEO (Bruce Wayne)*.
- **Focus Timer**: Built-in Pomodoro timer with Bat-signal glow to keep you locked in.

## 🛠 Tech Stack

- **Frontend**: React, Vite, TailwindCSS, Recharts, React-Markdown
- **Backend**: Node.js, Express, Multer
- **Database**: JSON File-based (Atomic writes, Zero-config)
- **Infrastructure**: Docker, Docker Compose

## 🏁 Quick Start (Deployment)

1. **Clone the repository:**
   git clone https://github.com/JustLikeANazi/BatCave-Portal.git
   cd BatCave-Portal

2. **Create the .env file** (Required, as it contains secrets):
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

All user data is safely stored outside the container in /opt/my-workspace-docker/data.
If you migrate servers, simply copy this folder to the new server.

## 🦇 License

Private & Confidential. Wayne Enterprise is watching.
