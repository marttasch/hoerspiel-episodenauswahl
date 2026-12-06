import type { SeriesConfig, SeriesGroup } from '@/types';
import { asterix } from './asterix';
import { ddf } from './ddf';
import { ddfKids } from './ddfKids';
import { fuenfFreunde } from './fuenfFreunde';
import { heddaHex } from './heddaHex';
import { minionsGru } from './minionsGru';
import { tkkg } from './tkkg';
import { dreiAusrufezeichen } from './dreiAusrufezeichen';
import { wickie } from './wickie';

/** All series in display order. Add new series here. */
export const seriesList: readonly SeriesConfig[] = [
  ddf,
  tkkg,
  dreiAusrufezeichen,
  fuenfFreunde,
  asterix,
  ddfKids,
  heddaHex,
  minionsGru,
  wickie,
];

/** Sections of the Serien screen, in display order. */
export const seriesGroups: readonly { id: SeriesGroup; label: string }[] = [
  { id: 'klassiker', label: 'Klassiker' },
  { id: 'kids', label: 'Kids' },
];

/** Series configs keyed by id. */
export const seriesRegistry: Readonly<Record<string, SeriesConfig>> = Object.fromEntries(
  seriesList.map((s) => [s.id, s]),
);

export function getSeries(id: string | null | undefined): SeriesConfig | undefined {
  if (!id || !Object.hasOwn(seriesRegistry, id)) return undefined;
  return seriesRegistry[id];
}

export function isSeriesId(id: string | null | undefined): id is string {
  return getSeries(id) !== undefined;
}

export { defaultPlatforms } from './platforms';
