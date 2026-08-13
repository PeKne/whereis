import { z } from "zod";

/**
 * A single OSM tag filter, e.g. `amenity=recycling`.
 * When `value` is null, the filter matches any element that has the key at all.
 */
export const tagFilterSchema = z.object({
  key: z.string().describe('OSM tag key, e.g. "amenity", "shop", "recycling:batteries".'),
  value: z
    .string()
    .nullable()
    .describe('OSM tag value, e.g. "recycling". Use null to match any value for the key.'),
  negate: z
    .boolean()
    .default(false)
    .describe("If true, the filter is negated (element must NOT match)."),
});

/**
 * A structured description of what to search for. We deliberately do NOT let the
 * model emit raw Overpass QL — instead it returns this typed spec and the server
 * assembles a safe, bbox-constrained query from it (see lib/overpass.ts).
 *
 * Filters within a group are combined with AND. Groups are combined with OR.
 */
export const querySpecSchema = z.object({
  elementTypes: z
    .array(z.enum(["node", "way", "relation"]))
    .min(1)
    .describe(
      "Which OSM element types to search. Most POIs are nodes; areas/buildings are ways or relations. Default to all three unless the request clearly implies points only.",
    ),
  filterGroups: z
    .array(
      z.object({
        filters: z.array(tagFilterSchema).min(1),
      }),
    )
    .min(1)
    .describe("OR-ed groups of AND-ed tag filters that describe the target features."),
  explanation: z
    .string()
    .describe("One short sentence, for the user, explaining what will be searched."),
});

export type QuerySpec = z.infer<typeof querySpecSchema>;

export const SYSTEM_PROMPT = `You translate a person's plain-language request into a structured OpenStreetMap (OSM) tag filter specification.

You do NOT write Overpass QL. You only choose OSM tags. The server builds the query.

Rules:
- Use real, standard OSM tags. Prefer widely-used keys/values from the OSM wiki.
- Combine multiple required conditions as filters within one group (AND).
- Use separate groups only when the request means "either / or".
- When a request names a sub-category, add the specific sub-tag in addition to the main tag.
- Most points of interest are nodes, but buildings/areas can be ways or relations. Default elementTypes to ["node","way","relation"] unless the request clearly means points only.

Examples of tag choices:
- "recycling points" -> amenity=recycling
- "recycling points with electric waste container" -> amenity=recycling AND recycling:small_appliances=yes
- "battery recycling" -> amenity=recycling AND recycling:batteries=yes
- "drinking water" -> amenity=drinking_water
- "cafes" -> amenity=cafe
- "supermarkets or convenience stores" -> group1: shop=supermarket ; group2: shop=convenience
- "vegan restaurants" -> amenity=restaurant AND diet:vegan=yes
- "benches" -> amenity=bench
- "electric vehicle charging" -> amenity=charging_station
- "pharmacies open now" (ignore "open now", not tag-mappable) -> amenity=pharmacy
- "public toilets" -> amenity=toilets`;
