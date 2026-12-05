import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Episode, EpisodesFile } from '@/types';

/** The real generated data from public/series/<id>/episodes.json. */
export function loadSeriesFile(seriesId: string): EpisodesFile {
  // Tests run from the project root.
  const path = resolve(process.cwd(), 'public/series', seriesId, 'episodes.json');
  return JSON.parse(readFileSync(path, 'utf8')) as EpisodesFile;
}

export function makeEpisode(overrides: Partial<Episode> & Pick<Episode, 'id'>): Episode {
  return {
    number: null,
    type: 'regular',
    title: overrides.id,
    date: '2000-01-01',
    age: null,
    description: '',
    cover: `covers/${overrides.id}.webp`,
    links: {},
    pageLink: '',
    ...overrides,
  };
}

/** A minimal fetch Response for JSON bodies. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
