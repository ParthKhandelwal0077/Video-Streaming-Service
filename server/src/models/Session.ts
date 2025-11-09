export interface Session {
  id: number;
  unique_id: string;
  host_id: number | null;
  video_id: number | null;
  current_time: number;
  is_playing: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateSessionInput {
  host_id?: number;
  video_id: number;
}

export interface SessionWithVideo extends Session {
  video: {
    id: number;
    url: string | null;
    file_path: string | null;
    type: 'youtube' | 'upload';
    title: string | null;
    duration: number | null;
  };
}

