export interface HealthResponse {
  status: "ok";
  timestamp: string;
}

/** Shape of the error body NestJS returns. */
export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
}
