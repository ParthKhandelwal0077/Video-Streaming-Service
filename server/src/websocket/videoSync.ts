import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import pool from '../db/connection';

interface SocketData {
  sessionId: string;
  userId?: number;
}

export function initializeWebSocket(server: HTTPServer) {
  const io = new SocketIOServer(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Join a session room
    socket.on('join_session', async (data: { sessionId: string; userId?: number }) => {
      const { sessionId } = data;
      socket.join(sessionId);
      socket.data.sessionId = sessionId;
      socket.data.userId = data.userId;

      // Get current session state
      try {
        const result = await pool.query(
          'SELECT current_time, is_playing FROM sessions WHERE unique_id = $1',
          [sessionId]
        );

        if (result.rows.length > 0) {
          socket.emit('session_state', {
            current_time: parseFloat(result.rows[0].current_time),
            is_playing: result.rows[0].is_playing
          });
        }
      } catch (error) {
        console.error('Error fetching session state:', error);
      }

      console.log(`Client ${socket.id} joined session ${sessionId}`);
    });

    // Handle play event
    socket.on('play', async (data: { sessionId: string; current_time: number }) => {
      const { sessionId, current_time } = data;
      
      try {
        await pool.query(
          'UPDATE sessions SET is_playing = true, current_time = $1, updated_at = CURRENT_TIMESTAMP WHERE unique_id = $2',
          [current_time, sessionId]
        );

        // Broadcast to all other clients in the session
        socket.to(sessionId).emit('play', { current_time });
      } catch (error) {
        console.error('Error handling play event:', error);
      }
    });

    // Handle pause event
    socket.on('pause', async (data: { sessionId: string; current_time: number }) => {
      const { sessionId, current_time } = data;
      
      try {
        await pool.query(
          'UPDATE sessions SET is_playing = false, current_time = $1, updated_at = CURRENT_TIMESTAMP WHERE unique_id = $2',
          [current_time, sessionId]
        );

        // Broadcast to all other clients in the session
        socket.to(sessionId).emit('pause', { current_time });
      } catch (error) {
        console.error('Error handling pause event:', error);
      }
    });

    // Handle seek event
    socket.on('seek', async (data: { sessionId: string; current_time: number }) => {
      const { sessionId, current_time } = data;
      
      try {
        await pool.query(
          'UPDATE sessions SET current_time = $1, updated_at = CURRENT_TIMESTAMP WHERE unique_id = $2',
          [current_time, sessionId]
        );

        // Broadcast to all other clients in the session
        socket.to(sessionId).emit('seek', { current_time });
      } catch (error) {
        console.error('Error handling seek event:', error);
      }
    });

    // Handle volume change
    socket.on('volume_change', (data: { sessionId: string; volume: number }) => {
      const { sessionId, volume } = data;
      // Broadcast to all other clients in the session
      socket.to(sessionId).emit('volume_change', { volume });
    });

    // Handle playback rate change
    socket.on('playback_rate_change', (data: { sessionId: string; playbackRate: number }) => {
      const { sessionId, playbackRate } = data;
      // Broadcast to all other clients in the session
      socket.to(sessionId).emit('playback_rate_change', { playbackRate });
    });

    // Handle time update (periodic sync)
    socket.on('time_update', async (data: { sessionId: string; current_time: number; is_playing: boolean }) => {
      const { sessionId, current_time, is_playing } = data;
      
      try {
        await pool.query(
          'UPDATE sessions SET current_time = $1, is_playing = $2, updated_at = CURRENT_TIMESTAMP WHERE unique_id = $3',
          [current_time, is_playing, sessionId]
        );
      } catch (error) {
        console.error('Error handling time update:', error);
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
}

