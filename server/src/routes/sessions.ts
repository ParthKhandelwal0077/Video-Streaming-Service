import { Router, Request, Response } from 'express';
import pool from '../db/connection';
import { CreateSessionInput } from '../models/Session';
import { CreateParticipantInput } from '../models/SessionParticipant';

const router = Router();

// Create a new session
router.post('/', async (req: Request, res: Response) => {
  try {
    const { host_id, video_id }: CreateSessionInput = req.body;
    
    if (!video_id) {
      return res.status(400).json({ error: 'Video ID is required' });
    }

    // Verify video exists
    const videoCheck = await pool.query('SELECT * FROM videos WHERE id = $1', [video_id]);
    if (videoCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const result = await pool.query(
      'INSERT INTO sessions (host_id, video_id) VALUES ($1, $2) RETURNING *',
      [host_id || null, video_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get session by unique_id
router.get('/:uniqueId', async (req: Request, res: Response) => {
  try {
    const { uniqueId } = req.params;
    
    const result = await pool.query(
      `SELECT s.*, v.id as video_id, v.url, v.file_path, v.type, v.title, v.duration
       FROM sessions s
       LEFT JOIN videos v ON s.video_id = v.id
       WHERE s.unique_id = $1`,
      [uniqueId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = result.rows[0];
    const sessionWithVideo = {
      id: session.id,
      unique_id: session.unique_id,
      host_id: session.host_id,
      video_id: session.video_id,
      current_time: parseFloat(session.current_time),
      is_playing: session.is_playing,
      created_at: session.created_at,
      updated_at: session.updated_at,
      video: {
        id: session.video_id,
        url: session.url,
        file_path: session.file_path,
        type: session.type,
        title: session.title,
        duration: session.duration
      }
    };

    res.json(sessionWithVideo);
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Join session as participant
router.post('/:uniqueId/join', async (req: Request, res: Response) => {
  try {
    const { uniqueId } = req.params;
    const { user_id } = req.body;

    // Get session by unique_id
    const sessionResult = await pool.query(
      'SELECT id FROM sessions WHERE unique_id = $1',
      [uniqueId]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const sessionId = sessionResult.rows[0].id;

    // Add participant (ignore if already exists due to UNIQUE constraint)
    try {
      const participantResult = await pool.query(
        'INSERT INTO session_participants (session_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING *',
        [sessionId, user_id || null]
      );

      if (participantResult.rows.length > 0) {
        res.status(201).json(participantResult.rows[0]);
      } else {
        res.json({ message: 'Already a participant' });
      }
    } catch (error) {
      // Handle unique constraint violation
      res.json({ message: 'Already a participant' });
    }
  } catch (error) {
    console.error('Error joining session:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update session state (for syncing)
router.patch('/:uniqueId/state', async (req: Request, res: Response) => {
  try {
    const { uniqueId } = req.params;
    const { current_time, is_playing } = req.body;

    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (current_time !== undefined) {
      updates.push(`current_time = $${paramCount++}`);
      values.push(current_time);
    }

    if (is_playing !== undefined) {
      updates.push(`is_playing = $${paramCount++}`);
      values.push(is_playing);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(uniqueId);

    const result = await pool.query(
      `UPDATE sessions SET ${updates.join(', ')} WHERE unique_id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating session state:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

