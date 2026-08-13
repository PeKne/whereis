"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { BBox, FeatureCollection } from "@/lib/overpass";

export interface MapHandle {
  getBBox: () => BBox | null;
}

interface MapViewProps {
  features: FeatureCollection | null;
}

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

const RESULTS_SOURCE = "results";
const RESULTS_LAYER = "results-points";

function popupHtml(props: Record<string, unknown>): string {
  const name = (props.name as string) || "Unnamed";
  const osmType = props.osmType as string;
  const osmId = props.osmId as number;
  let tags: Record<string, string> = {};
  try {
    tags = typeof props.tags === "string" ? JSON.parse(props.tags) : (props.tags as Record<string, string>);
  } catch {
    tags = {};
  }
  const tagLines = Object.entries(tags)
    .filter(([k]) => k !== "name")
    .slice(0, 12)
    .map(([k, v]) => `${k} = ${v}`)
    .join("<br/>");
  const osmUrl = `https://www.openstreetmap.org/${osmType}/${osmId}`;
  return `
    <div class="popup-title">${name}</div>
    <div class="popup-tags">${tagLines}</div>
    <a class="popup-link" href="${osmUrl}" target="_blank" rel="noreferrer">View on OSM ↗</a>
  `;
}

const MapView = forwardRef<MapHandle, MapViewProps>(function MapView(
  { features },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const loadedRef = useRef(false);

  useImperativeHandle(ref, () => ({
    getBBox: () => {
      const map = mapRef.current;
      if (!map) return null;
      const b = map.getBounds();
      return {
        south: b.getSouth(),
        west: b.getWest(),
        north: b.getNorth(),
        east: b.getEast(),
      };
    },
  }));

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: [16.6068, 49.1951], // Brno, CZ
      zoom: 13,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "bottom-right");

    map.on("load", () => {
      map.addSource(RESULTS_SOURCE, {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: RESULTS_LAYER,
        type: "circle",
        source: RESULTS_SOURCE,
        paint: {
          "circle-radius": 7,
          "circle-color": "#2b7cff",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
      loadedRef.current = true;

      map.on("click", RESULTS_LAYER, (e) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const geom = feature.geometry as GeoJSON.Point;
        new maplibregl.Popup()
          .setLngLat(geom.coordinates as [number, number])
          .setHTML(popupHtml(feature.properties as Record<string, unknown>))
          .addTo(map);
      });
      map.on("mouseenter", RESULTS_LAYER, () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", RESULTS_LAYER, () => {
        map.getCanvas().style.cursor = "";
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current || !features) return;

    const source = map.getSource(RESULTS_SOURCE) as maplibregl.GeoJSONSource | undefined;
    source?.setData(features as GeoJSON.FeatureCollection);

    if (features.features.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      for (const f of features.features) {
        bounds.extend(f.geometry.coordinates as [number, number]);
      }
      map.fitBounds(bounds, { padding: 80, maxZoom: 16, duration: 600 });
    }
  }, [features]);

  return <div id="map" ref={containerRef} />;
});

export default MapView;
