// Only the ID check from LangCore is used. No third-party props are loaded.
export function isUserAccessoryPartId(partId: string): boolean {
  return partId.startsWith('prop_user_') || partId.startsWith('badge_user_');
}
