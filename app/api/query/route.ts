import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { z } from "zod";
import { getModel } from "@/lib/llm";
import { querySpecSchema, SYSTEM_PROMPT } from "@/lib/prompt";
import { buildOverpassQuery, runOverpass, type BBox } from "@/lib/overpass";

export const runtime = "nodejs";

const requestSchema = z.object({
  text: z.string().min(1).max(500),
  bbox: z.object({
    south: z.number().min(-90).max(90),
    west: z.number().min(-180).max(180),
    north: z.number().min(-90).max(90),
    east: z.number().min(-180).max(180),
  }),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = requestSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { text, bbox } = parsed;

  let spec;
  try {
    const result = await generateObject({
      model: getModel(),
      schema: querySpecSchema,
      system: SYSTEM_PROMPT,
      prompt: `Request: ${text}`,
    });
    spec = result.object;
  } catch (err) {
    console.error("LLM translation failed:", err);
    return NextResponse.json(
      { error: "Could not understand that request. Try rephrasing." },
      { status: 502 },
    );
  }

  const overpassUrl =
    process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter";
  const query = buildOverpassQuery(spec, bbox as BBox);

  try {
    const geojson = await runOverpass(query, overpassUrl);
    return NextResponse.json({ spec, geojson, query });
  } catch (err) {
    console.error("Overpass query failed:", err);
    return NextResponse.json(
      { error: "The map data service failed or timed out. Try a smaller area." },
      { status: 502 },
    );
  }
}
