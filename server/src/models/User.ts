export interface User {
  id: number;
  username: string;
  email: string | null;
  created_at: Date;
}

export interface CreateUserInput {
  username: string;
  email?: string;
}

