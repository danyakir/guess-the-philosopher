import { writeFile } from 'node:fs/promises';
import pg from 'pg';
import { pickPortrait, type WikiSummary } from './portrait';
import type { GameData, Passage, Philosopher } from '../src/types';

const USER_AGENT = 'GuessThePhilosopher-export/1.0 (static game data export; github.com/danyakir/guess-the-philosopher)';

/** Wikipedia titles where the DB name is ambiguous or differs. */
const WIKI_TITLE: Record<string, string> = {
  Seneca: 'Seneca the Younger',
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GET with polite pacing and retry on 429 (honours Retry-After). */
async function politeFetch(url: string): Promise<Response> {
  for (let attempt = 0; attempt < 6; attempt++) {
    await sleep(400);
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.status !== 429) return res;
    const wait = Number(res.headers.get('retry-after')) || 5 * (attempt + 1);
    await sleep(wait * 1000);
  }
  throw new Error(`Still rate limited: ${url}`);
}

async function fetchPortrait(name: string) {
  const title = encodeURIComponent((WIKI_TITLE[name] ?? name).replace(/ /g, '_'));
  const res = await politeFetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`);
  if (!res.ok) return null;
  const summary = (await res.json()) as WikiSummary & { type?: string };
  if (summary.type === 'disambiguation') return null;
  return pickPortrait(summary);
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const phil = await client.query('select * from philosophers order by name');
    const pass = await client.query(
      "select * from passages where verification_status = 'verified' order by daily_order",
    );

    const philosophers: Philosopher[] = [];
    for (const r of phil.rows) {
      const portrait = await fetchPortrait(r.name);
      if (!portrait) console.warn(`No portrait found for ${r.name}`);
      philosophers.push({
        id: r.id,
        name: r.name,
        birthYear: r.birth_year,
        deathYear: r.death_year,
        birthPlace: r.birth_place,
        tradition: r.tradition,
        philosophicalSchools: r.philosophical_schools ?? [],
        biography: r.biography,
        majorIdeas: r.major_ideas ?? [],
        majorWorks: r.major_works ?? [],
        portraitUrl: portrait?.url ?? null,
        portraitCredit: portrait?.credit ?? null,
      });
    }

    const passages: Passage[] = pass.rows.map((r) => ({
      id: r.id,
      philosopherId: r.philosopher_id,
      dailyOrder: r.daily_order,
      text: r.text,
      workTitle: r.work_title,
      publicationYear: r.publication_year,
      originalLanguage: r.original_language,
      translationLanguage: r.translation_language,
      translator: r.translator,
      passageSourceName: r.passage_source_name,
      passageSourceUrl: r.passage_source_url,
      explanation: r.explanation,
      explanationSourceName: r.explanation_source_name,
      explanationSourceUrl: r.explanation_source_url,
    }));

    const data: GameData = { passages, philosophers };
    await writeFile('public/data.json', JSON.stringify(data, null, 1) + '\n');
    console.log(`Exported ${passages.length} passages, ${philosophers.length} philosophers`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
