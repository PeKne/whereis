"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import SearchBox from "@/components/SearchBox";
import type { MapHandle } from "@/components/MapView";
import type { FeatureCollection } from "@/lib/overpass";

// MapLibre needs `window`, so load the map only on the client.
const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

export default function Home() {
  const mapRef = useRef<MapHandle>(null);
  const [query, setQuery] = useState("");
  const [features, setFeatures] = useState<FeatureCollection | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function handleSubmit() {
    const bbox = mapRef.current?.getBBox();
    if (!bbox) {
      setStatus("Map is not ready yet.");
      setError(true);
      return;
    }

    setLoading(true);
    setError(false);
    setStatus("Interpreting your request…");

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: query, bbox }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(true);
        setStatus(data.error ?? "Something went wrong.");
        return;
      }

      const count = data.geojson.features.length as number;
      setFeatures(data.geojson);
      setError(false);
      setStatus(
        count === 0
          ? `No results in this area. ${data.spec?.explanation ?? ""}`.trim()
          : `Found ${count} result${count === 1 ? "" : "s"}. ${data.spec?.explanation ?? ""}`.trim(),
      );
    } catch {
      setError(true);
      setStatus("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <MapView ref={mapRef} features={features} />
      <SearchBox
        value={query}
        onChange={setQuery}
        onSubmit={handleSubmit}
        loading={loading}
        status={status}
        error={error}
      />
    </main>
  );
}
