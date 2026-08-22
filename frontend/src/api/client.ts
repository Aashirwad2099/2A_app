import { Capacitor } from '@capacitor/core';
import type { ApiError, ApiSuccess } from '../types/api';

function resolveApiBase(): string {
  const webBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
  const nativeBase = (import.meta.env.VITE_NATIVE_API_BASE_URL || '').replace(/\/$/, '');

  if (Capacitor.isNativePlatform()) {
    if (nativeBase) return nativeBase;
    if (webBase.startsWith('http://') || webBase.startsWith('https://')) return webBase;
  }

  return webBase;
}

const API_BASE = resolveApiBase();

export class ApiRequestError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const token = localStorage.getItem('accessToken');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const json = (await response.json()) as ApiSuccess<T> | ApiError;

  if (!response.ok || !json.success) {
    const err = json as ApiError;
    throw new ApiRequestError(err.message || 'Request failed', response.status, err.details);
  }

  return json.data;
}
