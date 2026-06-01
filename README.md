# 🗒️ Note Taking App (Full Stack)

## 🚀 Quick Start First (Web + Mobile + AI Setup)

### 1) Prerequisites
- Node.js (LTS recommended)
- npm
- MongoDB connection string (MongoDB Atlas or local MongoDB)
- Expo Go app on your phone (Android/iOS)

### 2) Backend + Web Version (runs from root folder)
1. Open terminal in the root project folder.
2. Install dependencies:
   npm install
3. Create a .env file in the root folder with:
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   HUGGINGFACE_API_KEY=your_huggingface_token
4. Start the server:
   npm run dev
   (or npm start)
5. Open the web app:
   http://localhost:3000

The Express server hosts the web app from the public folder and also serves the API.

### 3) Mobile Version (Expo + Expo Go QR)
1. Open a second terminal.
2. Move into the mobile app folder:
   cd mobile-notes
3. Install dependencies:
   npm install
4. Make sure the API URL points to your computer's LAN IP in src/config.js.
   Example format:
   http://YOUR_COMPUTER_IP:3000/api

   Important:
   - Your phone and computer must be on the same Wi-Fi network.
   - If your computer IP changes, update src/config.js again.
5. Start Expo:
   npx expo start
6. You will see a QR code in the terminal and/or Expo DevTools.
7. Open Expo Go on your phone and scan the QR code.
   - Android: scan directly in Expo Go
   - iPhone: scan with Camera, then open in Expo Go

If LAN mode fails, use tunnel mode:
- npx expo start --tunnel

### 4) AI Key Setup (Hugging Face) 🤖
This app uses Hugging Face inference for:
- note summarization
- tag generation
- action-item extraction

How to get a key:
1. Create/sign in to your Hugging Face account.
2. Go to Settings -> Access Tokens.
3. Create a token and copy it.
4. Put it in root .env as:
   HUGGINGFACE_API_KEY=your_token_here

Can you reuse an existing key?
- Yes, if your current .env already contains a valid HUGGINGFACE_API_KEY and it still has permission/quota, you can keep using it.
- If AI calls fail (401/403/quota), generate a new token.

---

## 🧰 Full Stack Overview

### Backend
- Node.js + Express
- MongoDB + Mongoose
- JWT auth
- Bcrypt password hashing
- CORS + JSON API
- Hugging Face inference integration

### Web Client
- Static HTML/CSS/JavaScript (served by Express)
- Markdown rendering with marked
- Syntax highlighting with highlight.js
- LocalStorage for web auth/session persistence

### Mobile Client
- Expo + React Native + Expo Router
- Secure token/user storage with expo-secure-store
- Draft persistence with AsyncStorage
- API integration via fetch wrappers

---

## 🗂️ Data Structures (Mongoose Models)

### User
Fields:
- username: String (required, unique)
- email: String (required, unique)
- password: String (required, hashed)
- profilePicture: String (base64/URL style payload)
- createdAt: Date

### Note
Fields:
- title: String (required)
- content: String (required)
- tags: String[]
- location: object
  - latitude: Number | null
  - longitude: Number | null
  - label: String
- userId: ObjectId reference to User (required)
- createdAt: Date
- updatedAt: Date

Design notes:
- Notes are user-scoped through userId.
- location is normalized before save/update.
- tags are always handled as arrays in controller logic.

---

## 🏛️ Software Architecture

### Architectural style
- Layered MVC-inspired backend:
  - Routes: API endpoint definitions
  - Controllers: request handling + business logic
  - Models: MongoDB schema/data layer
  - Middleware: cross-cutting auth concern

### Runtime composition
- Single Express server handles:
  - static web frontend serving
  - REST API endpoints
  - AI feature endpoints

### API route organization
- /api/auth
  - register, login, profile picture update
- /api/notes
  - CRUD note operations
  - AI endpoints mounted under notes namespace:
    - /summarize
    - /generate-tags
    - /extract-actions

### Security model
- JWT token generated at login (24h expiry).
- Protected routes require Authorization header with token.
- Passwords are hashed with bcrypt before storage.

---

## 🧠 Application Logic Flow

### Authentication flow
1. User registers with username/email/password.
2. Password is hashed and stored.
3. User logs in and receives JWT + user payload.
4. Client stores token:
   - Web: localStorage
   - Mobile: expo-secure-store
5. Protected requests include Authorization token.

### Notes CRUD flow
1. Create/update/delete/read requests hit /api/notes routes.
2. Auth middleware validates JWT and attaches req.userId.
3. Controller enforces note ownership checks for read/update/delete.
4. Data is persisted in MongoDB via Mongoose models.

### AI feature flow
1. Client sends note content/title to AI endpoints.
2. Server calls Hugging Face models.
3. If model is warming up or times out:
   - server returns fallback summary/actions where possible
   - clients include retry logic for warmup responses
4. UI displays summary/tags/action items.

---

## 📡 API Endpoints (High-Level)

### Auth
- POST /api/auth/register
- POST /api/auth/login
- PUT /api/auth/profile-picture (auth required)

### Notes
- POST /api/notes (auth required)
- GET /api/notes (auth required)
- GET /api/notes/:id (auth required)
- PUT /api/notes/:id (auth required)
- DELETE /api/notes/:id (auth required)

### AI
- POST /api/notes/summarize
- POST /api/notes/generate-tags
- POST /api/notes/extract-actions

---

## 🧪 Suggested Verification Checklist

- Backend boots with no missing environment-variable errors.
- Web app opens at localhost:3000.
- Register/login works on web.
- Note CRUD works and is user-isolated.
- Mobile app connects to backend using LAN IP.
- Expo Go launches app from QR code.
- AI summary/tags/actions return valid output.

---

## 📁 Project Structure (Top Level)

- server.js: app startup and middleware wiring
- routes/: endpoint maps
- controllers/: auth and notes business logic
- models/: Mongoose schemas
- middleware/: JWT auth
- public/: web frontend
- mobile-notes/: Expo React Native app

---

## ✅ Notes for Developers

- Root package scripts run backend/web server.
- Mobile scripts live in mobile-notes/package.json.
- Mobile API host is configured in mobile-notes/src/config.js.
- Required backend env vars:
  - MONGODB_URI
  - JWT_SECRET
  - HUGGINGFACE_API_KEY

Built with Express, MongoDB, and Expo to deliver one shared backend powering both web and mobile experiences. 🌐📱
