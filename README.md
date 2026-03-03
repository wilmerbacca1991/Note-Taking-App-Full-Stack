# 🧠✨ AI Note Taking App

A full-stack note taking application with authentication, Markdown editing, and AI-powered productivity tools.

---

## ▶️ Run Locally

```bash
npm install
npm start
```

Open: `http://localhost:3000`

---

## 🧪 Suggested Demo Flow

1. Register a new user 👤
2. Create a long note 📝
3. Click **✨ AI Summarize** (make sure to write/copy at least 50 characters)
4. Click **🏷️ Generate Tags** and select tags (make sure to write/copy at least 30 characters)
5. Click **✅ Extract Actions**
6. Save and view in **My Notes**

---

## 📌 What this app does

This app helps users write and manage notes while using AI to:

- ✂️ Summarize long notes
- 🏷️ Suggest relevant tags
- ✅ Extract actionable tasks from note content

Each user has a private account, and their notes are stored securely in MongoDB.

---

## 🚀 Core Features

### 🔐 Authentication & User Accounts
- Register with username, email, and password
- Login with JWT-based auth
- User-specific notes (each user only sees their own notes)

### 📝 Notes Management
- Create, edit, and delete notes
- View notes in the **My Notes** section
- Timestamps for created notes

### 🎨 Markdown Support
- Toolbar for common Markdown formatting:
  - **Bold**
  - *Italic*
  - Headings
  - Code blocks
- Live preview mode before saving
- Rendered Markdown in saved notes

### 🏷️ Tag Workflow
- Generate AI tag suggestions from note content
- Click tags to select/deselect
- Save selected tags with notes
- View saved tags directly on note cards

### ✅ Action Extraction Workflow
- Extract action items from note text
- Priority-aware outputs (e.g., `High`, `Medium`, `Low`)
- Visual list display for task-style review

### 📄 AI Summary Workflow
- Generate concise summary from note content
- Optional button to replace note content with generated summary

---

## 🤖 Hugging Face AI Integration

The app uses the **Hugging Face Inference API** via the official JS SDK:

- Package: `@huggingface/inference`
- Key source: `HUGGINGFACE_API_KEY` from environment variables

### 🔍 AI Features powered by Hugging Face

1. **AI Summarize**
	- Endpoint: `/api/notes/summarize`
	- Model: `facebook/bart-large-cnn`
	- Purpose: produce concise summaries of note content

2. **Generate Tags**
	- Endpoint: `/api/notes/generate-tags`
	- Model: `facebook/bart-large-mnli` (zero-shot classification)
	- Purpose: classify note content into top relevant labels

3. **Extract Actions**
	- Endpoint: `/api/notes/extract-actions`
	- Uses AI + extraction logic to return actionable task lines

### 🛡️ Reliability Handling

To improve user experience, the app includes:

- timeout handling for slow model responses
- warm-up awareness/fallback behavior
- retry behavior for transient inference delays

---

## 🧱 Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js + Express
- **Database:** MongoDB + Mongoose
- **Auth:** JSON Web Tokens (`jsonwebtoken`)
- **AI:** Hugging Face Inference API

---

## 📂 Project Structure

```text
controllers/      -> auth and note business logic
middleware/       -> auth middleware (JWT verification)
models/           -> Mongoose models (User, Note)
public/           -> frontend UI (HTML/CSS/JS)
routes/           -> API route definitions
server.js         -> app bootstrap + middleware + route mounting
```

---

## ⚙️ Environment Variables

Create a `.env` file in the project root with:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/notetakingapp
JWT_SECRET=your_strong_secret
HUGGINGFACE_API_KEY=hf_your_key_here
```

---

## 🔒 Security Notes

- Never commit real API keys or secrets to GitHub
- Keep `.env` private
- Rotate API keys if they were ever exposed

---

## 🙌 Credits

- 🤗 Hugging Face for AI inference models
- Node.js / Express / MongoDB open-source ecosystem

