export interface WikiSummary {
  thumbnail?: { source: string };
  originalimage?: { source: string };
  content_urls?: { desktop?: { page?: string } };
}

export interface Portrait {
  url: string;
  credit: string;
}

/** Choose the portrait image and a credit link (the Wikipedia page) from a REST summary. */
export function pickPortrait(summary: WikiSummary): Portrait | null {
  const url = summary.thumbnail?.source ?? summary.originalimage?.source;
  if (!url) return null;
  return { url, credit: summary.content_urls?.desktop?.page ?? 'https://en.wikipedia.org' };
}
