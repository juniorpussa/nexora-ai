// Private server configuration only. Neither profile.is_admin nor a claimed
// or implicitly confirmed email can grant billing/admin exemptions.
export function isConfiguredAdmin(env,user) {
  const id=String(user?.id||"").toLowerCase();
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))return false;
  return String(env?.ADMIN_USER_IDS||"").toLowerCase().split(/[,;\s]+/).filter(Boolean).includes(id);
}
