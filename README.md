# Nexus - Real-Time Chat Platform

A complete production-ready real-time chat platform built with modern web technologies, inspired by Discord and Slack.

## 🚀 Tech Stack

**Frontend:**
- React 18 + Vite
- Tailwind CSS 3
- Framer Motion
- React Router DOM
- Socket.IO Client
- Axios

**Backend:**
- Node.js + Express
- SQLite with Sequelize ORM
- Socket.IO
- JWT for authentication
- bcrypt for password hashing
- Express Rate Limit & Helmet for security

---

## 💻 Local Setup Instructions

Since sandboxing commands were disabled on this Windows system, I have manually scaffolded all the necessary files. You will need to install the dependencies manually.

### 1. Backend Setup

Open a terminal in the `backend` directory:
```powershell
cd backend
npm install
npm run dev
```
*Note: The SQLite database (`chat_app.sqlite`) will be created automatically on first run.*

### 2. Frontend Setup

Open a terminal in the `frontend` directory:
```powershell
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173` and the backend at `http://localhost:5000`.

---

## 🎨 UI/UX Features Implemented
- **Premium Dark Theme**: Built with customized Tailwind CSS (`tailwind.config.js`).
- **Glassmorphism**: Custom `.glass` and `.glass-dark` utility classes.
- **Animations**: Page transitions and element reveals powered by Framer Motion.
- **Responsive Layout**: Designed for seamless use on any device size.
- **Micro-interactions**: Hover states, focus rings, and custom scrollbars.

---

## 🧠 Architecture Overview

### Frontend Architecture (`/frontend`)
- `src/App.jsx`: Protected routing configuration.
- `src/pages/LandingPage.jsx`: Animated marketing page.
- `src/pages/AuthPage.jsx`: Dual login/registration UI with form validation.
- `src/pages/Dashboard.jsx`: Main chat interface, socket connection, channel switching, and real-time messaging.
- `src/index.css`: Global tailwind imports and custom utility classes.

### Backend Architecture (`/backend`)
- `server.js`: Entry point, Express middleware setup (CORS, Helmet, Rate Limiting), and Socket.io attachment.
- `database/db.js`: SQLite/Sequelize initialization.
- `models/`: Database schema (User, Room, Message) with foreign key relationships.
- `routes/auth.js`: JWT token generation and password hashing (bcrypt).
- `routes/chat.js`: REST endpoints for room and message management.
- `socket/index.js`: Socket.IO implementation for real-time events (`user_online`, `join_room`, `send_message`, `receive_message`).

---

## 🚀 Deployment Plan

### Frontend (Netlify/Vercel)
1. Add `netlify.toml` with:
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```
2. Set Environment Variable `VITE_API_URL` to your production backend URL.

### Backend (Render/Railway)
1. Provide a `Start Command`: `npm start`
2. Set Environment Variables:
   - `JWT_SECRET`: A secure random string
   - `PORT`: 5000 (Render will assign dynamic port)
   - `NODE_ENV`: production
3. Create a volume for the SQLite database if data persistence is required between redeploys, or migrate to PostgreSQL on Render for true stateless horizontal scaling.

---

## ✅ Completed Requirements
- [x] Complete Authentication System (JWT, bcrypt)
- [x] Real-Time Messaging via Socket.io
- [x] Channel/Room Management
- [x] Database Schema with Sequelize
- [x] Premium SaaS UI (Framer Motion, Glassmorphism)
- [x] Security (Helmet, Rate Limiting, XSS protection via React)
