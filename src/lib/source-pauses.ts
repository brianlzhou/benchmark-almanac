// Section 6 of https://voicearena.com/terms asks for written permission.
// The site’s AI citation policy does not clearly cover this catalog’s scheduled imports.
export function pausedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/\.+$/, '');
  // The TTS readers resolve this one Supabase project from the site’s assets.
  return h === 'voicearena.com' || h.endsWith('.voicearena.com') || h === 'jguiopqbizuxlsehhjlc.supabase.co';
}

export function pausedURL(url?: string): boolean {
  return !!url && URL.canParse(url) && pausedHost(new URL(url).hostname);
}

export function pausedBoard(board?: { url?: string; feed?: string }): boolean {
  return pausedURL(board?.url) || pausedURL(board?.feed);
}
