import ytdl from 'ytdl-core';
import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';

export interface YouTubeVideoInfo {
  title: string;
  duration: number;
  videoId: string;
}

export async function getYouTubeVideoInfo(url: string): Promise<YouTubeVideoInfo> {
  try {
    const videoId = ytdl.getVideoID(url);
    const info = await ytdl.getInfo(url);
    
    return {
      title: info.videoDetails.title,
      duration: parseInt(info.videoDetails.lengthSeconds),
      videoId: videoId,
    };
  } catch (error) {
    throw new Error('Failed to fetch YouTube video information');
  }
}

export async function downloadYouTubeVideo(
  url: string,
  outputPath: string
): Promise<string> {
  try {
    const videoId = ytdl.getVideoID(url);
    const outputFilePath = path.join(outputPath, `youtube-${videoId}-${Date.now()}.mp4`);

    // Get the best quality video stream
    const videoStream = ytdl(url, {
      quality: 'highestvideo',
      filter: 'videoandaudio',
    });

    // Create write stream
    const writeStream = fs.createWriteStream(outputFilePath);

    // Pipe video stream to file
    await pipeline(videoStream, writeStream);

    return outputFilePath;
  } catch (error) {
    console.error('Error downloading YouTube video:', error);
    throw new Error('Failed to download YouTube video');
  }
}

export async function streamYouTubeVideo(url: string, res: any): Promise<void> {
  try {
    const videoId = ytdl.getVideoID(url);
    
    // Get video info for headers
    const info = await ytdl.getInfo(url);
    const format = ytdl.chooseFormat(info.formats, { quality: 'highestvideo', filter: 'videoandaudio' });
    
    if (!format) {
      throw new Error('No suitable format found');
    }

    // Set response headers for streaming
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    
    // Get video stream
    const videoStream = ytdl(url, {
      quality: 'highestvideo',
      filter: 'videoandaudio',
    });

    // Pipe video stream to response
    videoStream.pipe(res);
    
    videoStream.on('error', (error) => {
      console.error('Stream error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Stream error' });
      }
    });
  } catch (error) {
    console.error('Error streaming YouTube video:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to stream YouTube video' });
    }
  }
}

