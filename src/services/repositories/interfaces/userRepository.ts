export interface UserRepository {
  getUsername(): string;
  saveUsername(username: string): void;
}
