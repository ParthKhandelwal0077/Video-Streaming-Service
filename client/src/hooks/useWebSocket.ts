import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseWebSocketOptions {
  sessionId: string;
  userId?: number;
  onPlay?: (data: { current_time: number }) => void;
  onPause?: (data: { current_time: number }) => void;
  onSeek?: (data: { current_time: number }) => void;
  onVolumeChange?: (data: { volume: number }) => void;
  onPlaybackRateChange?: (data: { playbackRate: number }) => void;
  onSessionState?: (data: { current_time: number; is_playing: boolean }) => void;
}

export function useWebSocket(options: UseWebSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const {
    sessionId,
    userId,
    onPlay,
    onPause,
    onSeek,
    onVolumeChange,
    onPlaybackRateChange,
    onSessionState,
  } = options;

  useEffect(() => {
    if (!sessionId) return;

    const wsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:3001';
    const socket = io(wsUrl, {
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WebSocket connected');
      socket.emit('join_session', { sessionId, userId });
    });

    socket.on('session_state', (data: { current_time: number; is_playing: boolean }) => {
      onSessionState?.(data);
    });

    socket.on('play', (data: { current_time: number }) => {
      onPlay?.(data);
    });

    socket.on('pause', (data: { current_time: number }) => {
      onPause?.(data);
    });

    socket.on('seek', (data: { current_time: number }) => {
      onSeek?.(data);
    });

    socket.on('volume_change', (data: { volume: number }) => {
      onVolumeChange?.(data);
    });

    socket.on('playback_rate_change', (data: { playbackRate: number }) => {
      onPlaybackRateChange?.(data);
    });

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    return () => {
      socket.disconnect();
    };
  }, [sessionId, userId]);

  const emitPlay = useCallback((current_time: number) => {
    socketRef.current?.emit('play', { sessionId, current_time });
  }, [sessionId]);

  const emitPause = useCallback((current_time: number) => {
    socketRef.current?.emit('pause', { sessionId, current_time });
  }, [sessionId]);

  const emitSeek = useCallback((current_time: number) => {
    socketRef.current?.emit('seek', { sessionId, current_time });
  }, [sessionId]);

  const emitVolumeChange = useCallback((volume: number) => {
    socketRef.current?.emit('volume_change', { sessionId, volume });
  }, [sessionId]);

  const emitPlaybackRateChange = useCallback((playbackRate: number) => {
    socketRef.current?.emit('playback_rate_change', { sessionId, playbackRate });
  }, [sessionId]);

  const emitTimeUpdate = useCallback((current_time: number, is_playing: boolean) => {
    socketRef.current?.emit('time_update', { sessionId, current_time, is_playing });
  }, [sessionId]);

  return {
    emitPlay,
    emitPause,
    emitSeek,
    emitVolumeChange,
    emitPlaybackRateChange,
    emitTimeUpdate,
  };
}

