export interface User {
  id: string;
  email: string;
  name: string | null;
  /** ISO 8601 string, as sent over JSON. */
  createdAt: string;
}

export interface CreateUserInput {
  email: string;
  name?: string;
}
