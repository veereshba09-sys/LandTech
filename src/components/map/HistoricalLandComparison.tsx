
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  useMap,
} from "react-leaflet";
import { geoJSON } from "leaflet";
import type { GeoJsonObject } from "geojson";
import "leaflet/dist/leaflet.css";

import SentinelTileLayer from "./SentinelTileLayer";
import { createSentinelMap } from "../../services/geeService";

interface Props {
  surveyNumber: string;
  boundaryGeojson: unknown;
}

function getBoundary(value: unknown): GeoJsonObject | null {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;

    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) {
      return null;
    }

    const result = parsed as GeoJsonObject;
    const layer = geoJSON(result);

    if (!layer.getBounds().isValid()) return null;

    return result;
  } catch {
    return null;
  }
}

function FitParcel({ boundary }: { boundary: GeoJsonObject | null }) {
  const map = useMap();

  useEffect(() => {
    if (boundary) {
      const bounds = geoJSON(boundary).getBounds();

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [25, 25] });
      }
    }
  }, [map, boundary]);

  return null;
}
 
function ComparisonMap({
  mapName,
  boundary,
}: {
  mapName: string | null;
  boundary: GeoJsonObject | null;
}) {
  const center: [number, number] = boundary
    ? (() => {
        const point = geoJSON(boundary).getBounds().getCenter();
        return [point.lat, point.lng];
      })()
    : [13.0827, 77.5913];

  return (
    <div style={{ height: 340, width: "100%", borderRadius: 12, overflow: "hidden" }}>
      <MapContainer
        center={center}
        zoom={16}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />

        {mapName && <SentinelTileLayer mapName={mapName} opacity={1} />}

        {boundary && (
          <GeoJSON
            data={boundary}
            style={{
              color: "#ff2929",
              weight: 2,
              fillColor: "#ff2929",
              fillOpacity: 0.08,
            }}
          />
        )}

        <FitParcel boundary={boundary} />
      </MapContainer>
    </div>
  );
}

export default function HistoricalLandComparison({
  surveyNumber,
  boundaryGeojson,
}: Props) {
  const boundary = useMemo(
    () => getBoundary(boundaryGeojson),
    [boundaryGeojson]
  );

  const [pastStart, setPastStart] = useState("2025-09-01");
  const [pastEnd, setPastEnd] = useState("2025-11-30");

  const [recentStart, setRecentStart] = useState("2026-09-01");
  const [recentEnd, setRecentEnd] = useState("2026-11-30");

  const [pastMapName, setPastMapName] = useState<string | null>(null);
  const [recentMapName, setRecentMapName] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadComparison = async () => {
    if (loading) return;

    setError("");
    setLoading(true);
    setPastMapName(null);
    setRecentMapName(null);

    try {
      const [past, recent] = await Promise.all([
        createSentinelMap(pastStart, pastEnd, 30),
        createSentinelMap(recentStart, recentEnd, 30),
      ]);

      setPastMapName(past.mapName);
      setRecentMapName(recent.mapName);
    } catch (err) {
      console.error("Historical comparison failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load satellite comparison."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      style={{
        marginTop: 28,
        padding: 22,
        borderRadius: 16,
        border: "1px solid var(--border)",
        background: "var(--surface)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 1.2,
            color: "#16a34a",
            marginBottom: 7,
          }}
        >
          GOOGLE EARTH ENGINE · SENTINEL-2
        </div>

        <h2 style={{ margin: "0 0 7px", fontSize: 22 }}>
          Historical Land Comparison
        </h2>

        <p style={{ margin: 0, color: "var(--muted)", fontSize: 13 }}>
          Compare satellite observations across two periods for Survey No.{" "}
          <strong>{surveyNumber}</strong>.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 16,
          marginBottom: 18,
        }}
      >
        <div>
          <h3 style={{ fontSize: 14, marginBottom: 10 }}>Past period</h3>

          <label style={{ display: "block", fontSize: 12, marginBottom: 5 }}>
            Start date
          </label>
          <input
            type="date"
            value={pastStart}
            onChange={(e) => setPastStart(e.target.value)}
            style={{ width: "100%", padding: 10, marginBottom: 10 }}
          />

          <label style={{ display: "block", fontSize: 12, marginBottom: 5 }}>
            End date
          </label>
          <input
            type="date"
            value={pastEnd}
            onChange={(e) => setPastEnd(e.target.value)}
            style={{ width: "100%", padding: 10 }}
          />
        </div>

        <div>
          <h3 style={{ fontSize: 14, marginBottom: 10 }}>Recent period</h3>

          <label style={{ display: "block", fontSize: 12, marginBottom: 5 }}>
            Start date
          </label>
          <input
            type="date"
            value={recentStart}
            onChange={(e) => setRecentStart(e.target.value)}
            style={{ width: "100%", padding: 10, marginBottom: 10 }}
          />

          <label style={{ display: "block", fontSize: 12, marginBottom: 5 }}>
            End date
          </label>
          <input
            type="date"
            value={recentEnd}
            onChange={(e) => setRecentEnd(e.target.value)}
            style={{ width: "100%", padding: 10 }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={loadComparison}
        disabled={loading || !boundary}
        style={{
          padding: "12px 20px",
          border: 0,
          borderRadius: 9,
          background: "#15803d",
          color: "#fff",
          fontWeight: 700,
          cursor: loading ? "wait" : "pointer",
          opacity: loading || !boundary ? 0.6 : 1,
        }}
      >
        {loading ? "Processing satellite imagery..." : "Compare satellite imagery"}
      </button>

      {!boundary && (
        <p style={{ color: "#d97706", fontSize: 13 }}>
          Valid parcel boundary GeoJSON is required for this comparison.
        </p>
      )}

      {error && (
        <p role="alert" style={{ color: "#dc2626", fontSize: 13 }}>
          {error}
        </p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 18,
          marginTop: 22,
        }}
      >
        <div>
          <h3 style={{ fontSize: 14 }}>Past satellite view</h3>
          <p style={{ fontSize: 12, color: "var(--muted)" }}>
            {pastStart} to {pastEnd}
          </p>

          {pastMapName ? (
            <ComparisonMap mapName={pastMapName} boundary={boundary} />
          ) : (
            <div style={{ padding: 35, textAlign: "center", background: "var(--app-bg)", borderRadius: 12 }}>
              Past imagery will appear here.
            </div>
          )}
        </div>

        <div>
          <h3 style={{ fontSize: 14 }}>Recent satellite view</h3>
          <p style={{ fontSize: 12, color: "var(--muted)" }}>
            {recentStart} to {recentEnd}
          </p>

          {recentMapName ? (
            <ComparisonMap mapName={recentMapName} boundary={boundary} />
          ) : (
            <div style={{ padding: 35, textAlign: "center", background: "var(--app-bg)", borderRadius: 12 }}>
              Recent imagery will appear here.
            </div>
          )}
        </div>
      </div>

      <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 18 }}>
        Imagery availability depends on satellite acquisition and cloud
        conditions. This comparison is for visual monitoring, not legal
        boundary verification.
      </p>
    </section>
  );
}
