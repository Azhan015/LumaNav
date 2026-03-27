# ✦ LumaNav Intelligent Gaming UI ✦

A production-ready navigation system for modern gaming interfaces, featuring age-adaptive aesthetics, 3D depth trails, and real-time backend synchronization.

## 🚀 Step-by-Step Setup Guide

Follow these steps to get the system running locally:

### 1. Prerequisites
- **Node.js** (v18+)
- **Docker Desktop** (For MongoDB)
- **NPM** (Included with Node.js)

### 2. Database Initialization
This project uses MongoDB for preference persistence and analytics.
Run the following in your terminal to start the database container:
```powershell
docker-compose up -d
```
*Note: This will start MongoDB on `localhost:27017`.*

### 3. Server Configuration
I have already created a `.env` file for you based on `.env.example`.
- **PORT**: `3001` (Backend API & Frontend Host)
- **MONGO_URI**: `mongodb://localhost:27017/lumanav`
- **JWT_SECRET**: Set for development

### 4. Dependency Installation
Install the required Node.js packages:
```powershell
npm.cmd install
```

### 5. Running the Application
Start the unified server:
```powershell
npm.cmd start
```
*The server will now be listening at http://localhost:3001.*

### 6. Verification
Open your browser and navigate to:
**http://localhost:3001**

The application will serve the frontend UI and automatically connect to the backend API.

---

## 🛠 Features & Architecture

- **Three.js Depth Layer**: Real-time 3D trail effects using optimized instanced rendering.
- **Age-Adaptive UI**: Dynamic profile adjustments (particle count, colors, sound pitch) based on 4 generational cohorts.
- **Magnetic Navigation**: UI elements with attraction fields to enhance cursor flow.
- **Backend Analytics**: Joi-validated session tracking, cohort performance comparison, and persistent heatmap memory.
- **Web Audio Engine**: Procedural spatial audio with reverb profiles and frequency maps.

## 🔐 Security & Production Notes
- The included `JWT_SECRET` is for development only. Change it before production deployment.
- Ensure CORS `CLIENT_URL` in `.env` matches your production domain.
- The `Dockerfile` is provided for containerized deployment of the entire stack.
