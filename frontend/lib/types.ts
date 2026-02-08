// Type definitions for the application

export interface UserSession {
  id: string;
  email: string;
  name?: string;
  token?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: UserSession;
  token: string;
}
