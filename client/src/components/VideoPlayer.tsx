import { useEffect, useRef } from 'react';
import Plyr from 'plyr-react';
import 'plyr-react/dist/plyr.css';
import { Video } from '../services/api';

interface VideoPlayerProps {
  video: Video;
  sessionId: string;
  onPlay?: (currentTime: number) => void;
  onPause?: (currentTime: number) => void;
  onSeek?: (currentTime: number) => void;
  onVolumeChange?: (volume: number) => void;
  onPlaybackRateChange?: (playbackRate: number) => void;
  onTimeUpdate?: (currentTime: number, isPlaying: boolean) => void;
  externalCurrentTime?: number;
  externalIsPlaying?: boolean;
  isSyncing?: boolean;
}

export function VideoPlayer({
  video,
  sessionId,
  onPlay,
  onPause,
  onSeek,
  onVolumeChange,
  onPlaybackRateChange,
  onTimeUpdate,
  externalCurrentTime,
  externalIsPlaying,
  isSyncing = false,
}: VideoPlayerProps) {
  const playerRef = useRef<any>(null);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Get video source - all videos are now served as files
  const getVideoSource = () => {
    if (video.file_path) {
      // Extract filename from path and construct URL
      const filename = video.file_path.split(/[/\\]/).pop();
      return `/api/videos/${video.id}/file`;
    }
    return null;
  };

  const source = getVideoSource();

  useEffect(() => {
    if (!playerRef.current || !source) return;

    const getPlayer = () => {
      // plyr-react exposes player via ref.current
      if (playerRef.current && typeof playerRef.current === 'object') {
        return playerRef.current.plyr || playerRef.current;
      }
      return null;
    };

    const player = getPlayer();
    if (!player) return;

    // Handle external sync
    if (isSyncing && externalCurrentTime !== undefined) {
      const currentTime = player.currentTime || 0;
      const timeDiff = Math.abs(currentTime - externalCurrentTime);

      // Only sync if difference is significant (> 0.5 seconds)
      if (timeDiff > 0.5) {
        player.currentTime = externalCurrentTime;
      }

      // Sync playing state
      if (externalIsPlaying !== undefined) {
        if (externalIsPlaying && player.paused) {
          player.play().catch(() => {});
        } else if (!externalIsPlaying && !player.paused) {
          player.pause();
        }
      }
    }

    // Play event
    const handlePlay = () => {
      if (!isSyncing && player.currentTime !== undefined) {
        onPlay?.(player.currentTime);
      }
    };

    // Pause event
    const handlePause = () => {
      if (!isSyncing && player.currentTime !== undefined) {
        onPause?.(player.currentTime);
      }
    };

    // Seeked event
    const handleSeeked = () => {
      if (!isSyncing && player.currentTime !== undefined) {
        onSeek?.(player.currentTime);
      }
    };

    // Volume change
    const handleVolumeChange = () => {
      if (!isSyncing && player.volume !== undefined) {
        onVolumeChange?.(player.volume);
      }
    };

    // Rate change
    const handleRateChange = () => {
      if (!isSyncing && player.playbackRate !== undefined) {
        onPlaybackRateChange?.(player.playbackRate);
      }
    };

    // Time update (periodic sync)
    const handleTimeUpdate = () => {
      if (!isSyncing && onTimeUpdate && player.currentTime !== undefined) {
        // Throttle time updates
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current);
        }
        syncTimeoutRef.current = setTimeout(() => {
          onTimeUpdate(player.currentTime, !player.paused);
        }, 1000); // Update every second
      }
    };

    player.on('play', handlePlay);
    player.on('pause', handlePause);
    player.on('seeked', handleSeeked);
    player.on('volumechange', handleVolumeChange);
    player.on('ratechange', handleRateChange);
    player.on('timeupdate', handleTimeUpdate);

    return () => {
      player.off('play', handlePlay);
      player.off('pause', handlePause);
      player.off('seeked', handleSeeked);
      player.off('volumechange', handleVolumeChange);
      player.off('ratechange', handleRateChange);
      player.off('timeupdate', handleTimeUpdate);
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [
    source,
    isSyncing,
    externalCurrentTime,
    externalIsPlaying,
    onPlay,
    onPause,
    onSeek,
    onVolumeChange,
    onPlaybackRateChange,
    onTimeUpdate,
  ]);

  if (!source) {
    return <div>No video source available</div>;
  }

  const plyrProps: any = {
    source: {
      type: 'video',
      sources: [
        {
          src: source,
          type: 'video/mp4',
        },
      ],
    },
    options: {
      controls: [
        'play-large',
        'play',
        'progress',
        'current-time',
        'duration',
        'mute',
        'volume',
        'settings',
        'fullscreen',
      ],
      settings: ['captions', 'quality', 'speed'],
    },
  };

  return (
    <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
      <Plyr ref={playerRef} {...plyrProps} />
    </div>
  );
}

