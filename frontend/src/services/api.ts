import type {
  Activity,
  AdjustActivityPayload,
  AuthResponse,
  Challenge,
  ChallengeProgress,
  Character,
  CreateActivityPayload,
  HistoryItem,
  RankingItem,
  UserSummary,
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('perez_kombat_token');
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    }),
  me: () => request<UserSummary>('/api/users/me'),
  users: () => request<UserSummary[]>('/api/users'),
  character: () => request<Character>('/api/characters/me'),
  ranking: () => request<RankingItem[]>('/api/characters/ranking'),
  createActivity: (payload: CreateActivityPayload) =>
    request<Activity>('/api/activities', { method: 'POST', body: JSON.stringify(payload) }),
  myActivities: () => request<Activity[]>('/api/activities/me'),
  pendingValidation: () => request<Activity[]>('/api/activities/pending-validation'),
  approveActivity: (id: number) => request<Activity>(`/api/activities/${id}/approve`, { method: 'POST' }),
  adjustActivity: (id: number, payload: AdjustActivityPayload) =>
    request<Activity>(`/api/activities/${id}/adjust`, { method: 'POST', body: JSON.stringify(payload) }),
  rejectActivity: (id: number, comment: string) =>
    request<Activity>(`/api/activities/${id}/reject`, { method: 'POST', body: JSON.stringify({ comment }) }),
  activeChallenges: () => request<Challenge[]>('/api/challenges/active'),
  challengeProgress: () => request<ChallengeProgress[]>('/api/challenges/progress'),
  history: () => request<HistoryItem[]>('/api/history/me')
};
