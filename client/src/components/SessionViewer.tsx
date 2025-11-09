import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { sessionsApi, Session } from '../services/api';
import { VideoPlayer } from './VideoPlayer';
import { useWebSocket } from '../hooks/useWebSocket';

export function SessionViewer() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setError('Invalid session ID');
      setLoading(false);
      return;
    }

    const loadSession = async () => {
      try {
        const response = await sessionsApi.getByUniqueId(sessionId);
        setSession(response.data);
        setCurrentTime(response.data.current_time);
        setIsPlaying(response.data.is_playing);
        await sessionsApi.join(sessionId);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load session');
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [sessionId]);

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

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading session...</div>;
  }

  if (error || !session) {
    return (
      <div style={{ padding: '20px' }}>
        <p style={{ color: 'red' }}>{error || 'Session not found'}</p>
        <button onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2>Session: {session.video.title || 'Untitled Video'}</h2>
        <p>Session ID: <strong>{sessionId}</strong></p>
        <button onClick={() => navigate('/')} style={{ marginTop: '10px' }}>
          Create New Session
        </button>
      </div>
      {session.video && (
        <VideoPlayer
          video={session.video}
          sessionId={sessionId!}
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
      )}
    </div>
  );
}

