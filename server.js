const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const REQUIRED_ENV_VARS = ['MONGODB_URI', 'JWT_SECRET', 'HUGGINGFACE_API_KEY'];

function validateRequiredEnv() {
    const missing = REQUIRED_ENV_VARS.filter((envVar) => !process.env[envVar] || !process.env[envVar].trim());

    if (missing.length > 0) {
        console.error(`Missing required environment variables: ${missing.join(', ')}`);
        process.exit(1);
    }
}

validateRequiredEnv();

const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');
const aiRoutes = require('./routes/aiRoutes');
const app = express();

const allowedOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000'
];

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    }
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// IMPORTANT: AI routes are mounted before regular note routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', aiRoutes);
app.use('/api/notes', noteRoutes);

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB connected');

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (err) {
        console.error('MongoDB connection error:', err);
        process.exit(1);
    }
}

startServer();