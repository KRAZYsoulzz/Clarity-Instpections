/**
 * API Configuration — Server URL management
 */

// Production URL — update when deploying to Railway
export const API_BASE = "http://192.168.1.217:3000";

export const endpoints = {
  login: `${API_BASE}/api/auth/login`,
  register: `${API_BASE}/api/auth/register`,
  jobs: `${API_BASE}/api/jobs`,
  photos: `${API_BASE}/api/photos`,
  messages: `${API_BASE}/api/messages`,
  reports: (jobId: string) => `${API_BASE}/api/reports/${jobId}/generate`,
  health: `${API_BASE}/health`,
} as const;
