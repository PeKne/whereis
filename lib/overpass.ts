import type { QuerySpec } from "./prompt";

export interface BBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface FeatureProperties {
  osmType: "node" | "way" | "relation";
  osmId: number;
  name?: string;
  tags: Record<string, string>;
}

export type PointFeature = {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: FeatureProperties;
};

export type FeatureCollection = {
  type: "FeatureCollection";
  features: PointFeature[];
};

const MAX_ELEMENTS = 200;
const OVERPASS_TIMEOUT = 25;

/** Escape a tag value for safe embedding inside an Overpass double-quoted string. */
function escapeValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/** Escape a tag key. Keys are simpler but may contain colons; still quote them. */
function escapeKey(key: string): string {
  return key.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/**
 * Assemble safe Overpass QL from a structured spec. The bbox and output caps are
 * always injected server-side; the model never provides raw query text.
 */
export function buildOverpassQuery(spec: QuerySpec, bbox: BBox): string {
  const { south, west, north, east } = bbox;
  const bboxClause = `(${south},${west},${north},${east})`;

  const elementTypes = spec.elementTypes.length
    ? Array.from(new Set(spec.elementTypes))
    : ["node", "way", "relation"];

  const statements: string[] = [];

  for (const group of spec.filterGroups) {
    const filterStr = group.filters
      .map((f) => {
        const key = escapeKey(f.key);
        if (f.value === null || f.value === undefined) {
          return f.negate ? `[!"${key}"]` : `["${key}"]`;
        }
        const op = f.negate ? "!=" : "=";
        return `["${key}"${op}"${escapeValue(f.value)}"]`;
      })
      .join("");

    for (const el of elementTypes) {
      statements.push(`  ${el}${filterStr}${bboxClause};`);
    }
  }

  return [
    `[out:json][timeout:${OVERPASS_TIMEOUT}];`,
    "(",
    ...statements,
    ");",
    `out center ${MAX_ELEMENTS};`,
  ].join("\n");
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

/** Run an Overpass query and normalize the result to a GeoJSON point collection. */
export async function runOverpass(
  query: string,
  overpassUrl: string,
): Promise<FeatureCollection> {
  const res = await fetch(overpassUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: query }).toString(),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Overpass request failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as OverpassResponse;

  const features: PointFeature[] = [];
  for (const el of json.elements ?? []) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat === undefined || lon === undefined) continue;

    const tags = el.tags ?? {};
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lon, lat] },
      properties: {
        osmType: el.type,
        osmId: el.id,
        name: tags.name,
        tags,
      },
    });
  }

  return { type: "FeatureCollection", features };
}
