import type { UserRepository } from '../interfaces/userRepository';
import { localStorageClient, STORAGE_KEYS } from '../../storage/localStorageClient';

export class LocalUserRepository implements UserRepository {
  getUsername(): string {
    return localStorageClient.getRaw(STORAGE_KEYS.USERNAME) || 'User';
  }

  saveUsername(username: string): void {
    localStorageClient.setRaw(STORAGE_KEYS.USERNAME, username);
  }
}
