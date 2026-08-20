/**
 * parseSpotifyFiles
 * Accepts an array of File objects (Spotify extended streaming history JSON).
 * Returns { artists: AggEntry[], songs: AggEntry[], totalMs: number }
 */

export interface AggEntry {
  name: string;
  msPlayed: number;
  streams: number;
}

export interface ParseResult {
  artists: AggEntry[];
  songs:   AggEntry[];
  totalMs: number;
}

interface SpotifyRecord {
  master_metadata_track_name?: string;
  trackName?: string;
  master_metadata_album_artist_name?: string;
  artistName?: string;
  ms_played?: number;
  msPlayed?: number;
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file, 'utf-8');
  });
}

export async function parseSpotifyFiles(files: File[]): Promise<ParseResult> {
  const artistMap = new Map<string, AggEntry>();
  const songMap   = new Map<string, AggEntry>();
  let totalMs = 0;

  for (const file of files) {
    const text = await readFileAsText(file);
    let records: SpotifyRecord[] = [];
    try {
      records = JSON.parse(text);
    } catch {
      console.warn(`Could not parse ${file.name}, skipping.`);
      continue;
    }

    if (!Array.isArray(records)) continue;

    for (const rec of records) {
      const ms =
        typeof rec.ms_played === 'number' ? rec.ms_played :
        typeof rec.msPlayed   === 'number' ? rec.msPlayed : 0;

      if (ms <= 0) continue;
      totalMs += ms;

      // Artist
      const artist =
        rec.master_metadata_album_artist_name ||
        rec.artistName ||
        'Unknown Artist';

      if (artist && artist !== 'null') {
        const existing = artistMap.get(artist);
        if (existing) {
          existing.msPlayed += ms;
          existing.streams  += 1;
        } else {
          artistMap.set(artist, { name: artist, msPlayed: ms, streams: 1 });
        }
      }

      // Song
      const track =
        rec.master_metadata_track_name ||
        rec.trackName ||
        'Unknown Track';

      const songKey = `${track}|||${artist}`;
      if (track && track !== 'null') {
        const existing = songMap.get(songKey);
        if (existing) {
          existing.msPlayed += ms;
          existing.streams  += 1;
        } else {
          songMap.set(songKey, { name: track, msPlayed: ms, streams: 1 });
        }
      }
    }
  }

  const top = <T extends AggEntry>(map: Map<string, T>, n: number) =>
    [...map.values()]
      .sort((a, b) => b.msPlayed - a.msPlayed)
      .slice(0, n);

  return {
    artists: top(artistMap, 20),
    songs:   top(songMap,   20),
    totalMs,
  };
}

/* ── Time formatting helpers ──────────────────────────── */
export function msToHours(ms: number): number {
  return ms / 3_600_000;
}

export function msToBreakdown(ms: number): { days: number; hours: number; minutes: number } {
  const totalMinutes = Math.floor(ms / 60_000);
  const days    = Math.floor(totalMinutes / 1440);
  const hours   = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return { days, hours, minutes };
}

export function formatHours(ms: number): string {
  return msToHours(ms).toFixed(1) + 'h';
}
