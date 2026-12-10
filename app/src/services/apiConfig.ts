/**
 * API Configuration — Server URL management
 */

// Production URL — Railway deployment
export const API_BASE = "https://inspection-dashboard-production.up.railway.app";

export const endpoints = {
  login: `${API_BASE}/api/auth/login`,
  register: `${API_BASE}/api/auth/register`,
  jobs: `${API_BASE}/api/jobs`,
  photos: `${API_BASE}/api/photos`,
  messages: `${API_BASE}/api/messages`,
  reports: (jobId: string) => `${API_BASE}/api/reports/${jobId}/generate`,
  health: `${API_BASE}/health`,
} as const;
