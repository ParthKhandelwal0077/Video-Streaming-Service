export interface Video {
  id: number;
  url: string | null;
  file_path: string | null;
  type: 'youtube' | 'upload';
  title: string | null;
  duration: number | null;
  created_at: Date;
}

export interface CreateVideoInput {
  url?: string;
  file_path?: string;
  type: 'youtube' | 'upload';
  title?: string;
  duration?: number;
}

