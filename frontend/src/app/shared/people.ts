/** The signed-in user's username, as the guard stores it (older logins stored it JSON-quoted). */
export function currentUser(): string | null {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  return raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1) : raw;
}

/** "lea.schmidt" for "lea.schmidt@example.org": usernames are OAuth e-mail addresses. */
export function displayName(username: string): string {
  const at = username.indexOf('@');
  return at > 0 ? username.slice(0, at) : username;
}

/** "a, b and c" */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
