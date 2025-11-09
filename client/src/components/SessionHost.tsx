import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { videosApi, sessionsApi, Video } from '../services/api';
import { VideoPlayer } from './VideoPlayer';
import { useWebSocket } from '../hooks/useWebSocket';

export function SessionHost() {
  const [videoType, setVideoType] = useState<'youtube' | 'upload'>('youtube');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    emitPlay,
    emitPause,
    emitSeek,
    emitVolumeChange,
    emitPlaybackRateChange,
    emitTimeUpdate,
  } = useWebSocket({
    sessionId: sessionId || '',
    onPlay: (data) => {
      setIsSyncing(true);
      setCurrentTime(data.current_time);
      setIsPlaying(true);
      setTimeout(() => setIsSyncing(false), 100);
    },
    onPause: (data) => {
      setIsSyncing(true);
      setCurrentTime(data.current_time);
      setIsPlaying(false);
      setTimeout(() => setIsSyncing(false), 100);
    },
    onSeek: (data) => {
      setIsSyncing(true);
      setCurrentTime(data.current_time);
      setTimeout(() => setIsSyncing(false), 100);
    },
    onVolumeChange: () => {},
    onPlaybackRateChange: () => {},
    onSessionState: (data) => {
      setCurrentTime(data.current_time);
      setIsPlaying(data.is_playing);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleCreateSession = async () => {
    setLoading(true);
    setError('');

    try {
      let videoData: Video;

      if (videoType === 'youtube') {
        if (!youtubeUrl.trim()) {
          setError('Please enter a YouTube URL');
          setLoading(false);
          return;
        }
        const formData = new FormData();
        formData.append('type', 'youtube');
        formData.append('url', youtubeUrl);
        const response = await videosApi.create(formData);
        videoData = response.data;
      } else {
        if (!selectedFile) {
          setError('Please select a video file');
          setLoading(false);
          return;
        }
        const formData = new FormData();
        formData.append('type', 'upload');
        formData.append('video', selectedFile);
        const response = await videosApi.create(formData);
        videoData = response.data;
      }

      // Create session
      const sessionResponse = await sessionsApi.create({
        video_id: videoData.id,
      });

      setSessionId(sessionResponse.data.unique_id);
      setVideo(videoData);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create session');
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = (currentTime: number) => {
    emitPlay(currentTime);
  };

  const handlePause = (currentTime: number) => {
    emitPause(currentTime);
  };

  const handleSeek = (currentTime: number) => {
    emitSeek(currentTime);
  };

  const handleVolumeChange = (volume: number) => {
    emitVolumeChange(volume);
  };

  const handlePlaybackRateChange = (playbackRate: number) => {
    emitPlaybackRateChange(playbackRate);
  };

  const handleTimeUpdate = (currentTime: number, isPlaying: boolean) => {
    emitTimeUpdate(currentTime, isPlaying);
  };

  if (sessionId && video) {
    return (
      <div style={{ padding: '20px' }}>
        <div style={{ marginBottom: '20px' }}>
          <h2>Session Active</h2>
          <p>Session ID: <strong>{sessionId}</strong></p>
          <p>Share this URL: <strong>{window.location.origin}/session/{sessionId}</strong></p>
          <button onClick={() => navigate('/')} style={{ marginTop: '10px' }}>
            Create New Session
          </button>
        </div>
        <VideoPlayer
          video={video}
          sessionId={sessionId}
          onPlay={handlePlay}
          onPause={handlePause}
          onSeek={handleSeek}
          onVolumeChange={handleVolumeChange}
          onPlaybackRateChange={handlePlaybackRateChange}
          onTimeUpdate={handleTimeUpdate}
          externalCurrentTime={currentTime}
          externalIsPlaying={isPlaying}
          isSyncing={isSyncing}
        />
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h1>Create Video Session</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <label>
          <input
            type="radio"
            value="youtube"
            checked={videoType === 'youtube'}
            onChange={(e) => setVideoType(e.target.value as 'youtube')}
            style={{ marginRight: '10px' }}
          />
          YouTube URL
        </label>
        <label style={{ marginLeft: '20px' }}>
          <input
            type="radio"
            value="upload"
            checked={videoType === 'upload'}
            onChange={(e) => setVideoType(e.target.value as 'upload')}
            style={{ marginRight: '10px' }}
          />
          Upload Video
        </label>
      </div>

      {videoType === 'youtube' ? (
        <div style={{ marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Enter YouTube URL"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            style={{ width: '100%', padding: '10px', fontSize: '16px' }}
          />
        </div>
      ) : (
        <div style={{ marginBottom: '20px' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{ padding: '10px 20px', marginBottom: '10px' }}
          >
            Select Video File
          </button>
          {selectedFile && (
            <p>Selected: {selectedFile.name}</p>
          )}
        </div>
      )}

      {error && (
        <div style={{ color: 'red', marginBottom: '20px' }}>
          {error}
        </div>
      )}

      <button
        onClick={handleCreateSession}
        disabled={loading}
        style={{
          padding: '10px 20px',
          fontSize: '16px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'Creating...' : 'Create Session'}
      </button>
    </div>
  );
}

