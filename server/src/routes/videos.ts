import { Router, Request, Response } from 'express';
import pool from '../db/connection';
import { CreateVideoInput } from '../models/Video';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getYouTubeVideoInfo, downloadYouTubeVideo, streamYouTubeVideo } from '../services/youtubeDownloader';
import ytdl from 'ytdl-core';

const router = Router();

// Configure multer for file uploads
const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|webm|ogg|mov|avi/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  }
});

// Create a video (YouTube URL or uploaded file)
router.post('/', upload.single('video'), async (req: Request, res: Response) => {
  try {
    const { type, title, url } = req.body;

    if (!type || (type !== 'youtube' && type !== 'upload')) {
      return res.status(400).json({ error: 'Invalid video type. Must be "youtube" or "upload"' });
    }

    let videoData: CreateVideoInput;

    if (type === 'youtube') {
      if (!url) {
        return res.status(400).json({ error: 'YouTube URL is required' });
      }

      // Validate YouTube URL
      if (!ytdl.validateURL(url)) {
        return res.status(400).json({ error: 'Invalid YouTube URL' });
      }

      // Get video info and download
      try {
        const videoInfo = await getYouTubeVideoInfo(url);
        const downloadedPath = await downloadYouTubeVideo(url, uploadDir);
        
        videoData = {
          type: 'youtube',
          url: url, // Keep original URL for reference
          title: title || videoInfo.title,
          file_path: downloadedPath,
          duration: videoInfo.duration
        };
      } catch (error: any) {
        console.error('Error processing YouTube video:', error);
        return res.status(500).json({ error: error.message || 'Failed to process YouTube video' });
      }
    } else {
      if (!req.file) {
        return res.status(400).json({ error: 'Video file is required' });
      }
      videoData = {
        type: 'upload',
        file_path: req.file.path,
        title: title || req.file.originalname,
        url: undefined,
        duration: undefined
      };
    }

    const result = await pool.query(
      'INSERT INTO videos (url, file_path, type, title, duration) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [videoData.url, videoData.file_path, videoData.type, videoData.title, videoData.duration]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating video:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all videos
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM videos ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get video by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM videos WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const video = result.rows[0];
    res.json(video);
  } catch (error) {
    console.error('Error fetching video:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Serve video file (stream)
router.get('/:id/file', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM videos WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const video = result.rows[0];
    
    // If it's an uploaded file, serve it directly
    if (video.type === 'upload' && video.file_path) {
      const filePath = path.resolve(video.file_path);
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
          // Handle range requests for video streaming
          const parts = range.replace(/bytes=/, "").split("-");
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
          const chunksize = (end - start) + 1;
          const file = fs.createReadStream(filePath, { start, end });
          const head = {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize,
            'Content-Type': 'video/mp4',
          };
          res.writeHead(206, head);
          file.pipe(res);
        } else {
          const head = {
            'Content-Length': fileSize,
            'Content-Type': 'video/mp4',
          };
          res.writeHead(200, head);
          fs.createReadStream(filePath).pipe(res);
        }
        return;
      }
      return res.status(404).json({ error: 'Video file not found' });
    }

    // If it's a YouTube video that was downloaded, serve the file
    if (video.type === 'youtube' && video.file_path) {
      const filePath = path.resolve(video.file_path);
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
          const parts = range.replace(/bytes=/, "").split("-");
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
          const chunksize = (end - start) + 1;
          const file = fs.createReadStream(filePath, { start, end });
          const head = {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize,
            'Content-Type': 'video/mp4',
          };
          res.writeHead(206, head);
          file.pipe(res);
        } else {
          const head = {
            'Content-Length': fileSize,
            'Content-Type': 'video/mp4',
          };
          res.writeHead(200, head);
          fs.createReadStream(filePath).pipe(res);
        }
        return;
      }
      
      // If file doesn't exist but we have URL, try to stream directly
      if (video.url) {
        return streamYouTubeVideo(video.url, res);
      }
    }

    res.status(400).json({ error: 'Video file not available' });
  } catch (error) {
    console.error('Error serving video file:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

