import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { initializeDatabase } from './db/init';
import { initializeWebSocket } from './websocket/videoSync';
import usersRouter from './routes/users';
import videosRouter from './routes/videos';
import sessionsRouter from './routes/sessions';
import path from 'path';

dotenv.config();

const app = express();
const server = createServer(app);

// Initialize WebSocket
const io = initializeWebSocket(server);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded videos
const uploadDir = process.env.UPLOAD_DIR || './uploads';
app.use('/uploads', express.static(path.resolve(uploadDir)));

// Routes
app.use('/api/users', usersRouter);
app.use('/api/videos', videosRouter);
app.use('/api/sessions', sessionsRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3001;

// Initialize database and start server
async function startServer() {
  try {
    await initializeDatabase();
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export { io };

