export interface SessionParticipant {
  id: number;
  session_id: number;
  user_id: number | null;
  joined_at: Date;
}

export interface CreateParticipantInput {
  session_id: number;
  user_id?: number;
}

