import { apiClient } from '../api/apiClient';
import {
  API_ENDPOINTS,
  type AuthResponse,
  type LoginRequest,
  type RegisterRequest,
  type UserResponse,
} from '../api/contracts';
import { localStorageClient } from '../storage/localStorageClient';

const AUTH_TOKEN_KEY = 'nexus-auth-token';

export const authService = {
  getToken(): string | null {
    return localStorageClient.getRaw(AUTH_TOKEN_KEY);
  },

  setToken(token: string): void {
    localStorageClient.setRaw(AUTH_TOKEN_KEY, token);
  },

  clearToken(): void {
    localStorageClient.remove(AUTH_TOKEN_KEY);
  },

  async register(request: RegisterRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH_REGISTER, request, {
      skipAuth: true,
    });
    this.setToken(response.accessToken);
    return response;
  },

  async login(request: LoginRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH_LOGIN, request, {
      skipAuth: true,
    });
    this.setToken(response.accessToken);
    return response;
  },

  async me(): Promise<UserResponse> {
    return apiClient.get<UserResponse>(API_ENDPOINTS.AUTH_ME);
  },

  logout(): void {
    this.clearToken();
  },
};

apiClient.setTokenProvider(() => authService.getToken());
