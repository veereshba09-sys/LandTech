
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

export interface ParcelSelection {
  surveyNumber: string;
  owner: string;
  area: string;
  landType: string;
}

interface LandMapProps {
  latitude?: number;
  longitude?: number;
  surveyNumber?: string;
  boundaryGeojson?: unknown;
  ownerName?: string;
  areaAcres?: number | string;
  onParcelSelect?: (parcel: ParcelSelection) => void;
}

function parseBoundary(value: unknown): GeoJsonObject | null {
  try {
    const parsed =
      typeof value === "string" ? JSON.parse(value) : value;

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("type" in parsed)
    ) {
      return null;
    }

    const candidate = parsed as GeoJsonObject;

    const allowedTypes = [
      "Feature",
      "FeatureCollection",
      "Polygon",
      "MultiPolygon",
      "GeometryCollection",
      "Point",
      "MultiPoint",
      "LineString",
      "MultiLineString",
    ];

    if (!allowedTypes.includes(candidate.type)) {
      return null;
    }

    const layer = geoJSON(candidate);

    if (layer.getLayers().length === 0) {
      return null;
    }

    if (!layer.getBounds().isValid()) {
      return null;
    }

    return candidate;
  } catch (error) {
    console.error("Invalid parcel boundary:", error);
    return null;
  }
}

function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();

    const observer = new ResizeObserver(() => {
      map.invalidateSize({
        animate: false,
        pan: false,
      });
    });

    observer.observe(container);
    map.invalidateSize();

    return () => observer.disconnect();
  }, [map]);

  return null;
}

function BoundaryZoom({
  boundary,
  latitude,
  longitude,
  surveyNumber,
}: {
  boundary: GeoJsonObject | null;
  latitude?: number;
  longitude?: number;
  surveyNumber: string;
}) {
  const map = useMap();

  useEffect(() => {
    if (!surveyNumber.trim()) return;

    if (boundary) {
      const bounds = geoJSON(boundary).getBounds();

      if (bounds.isValid()) {
        map.flyToBounds(bounds, {
          padding: [35, 35],
          maxZoom: 19,
          duration: 0.8,
          easeLinearity: 0.5,
        });

        return;
      }
    }

    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude !== undefined &&
      longitude !== undefined
    ) {
      map.flyTo([latitude, longitude], 18, {
        duration: 0.8,
        easeLinearity: 0.5,
      });
    }
  }, [map, boundary, latitude, longitude, surveyNumber]);

  return null;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}

export default function LandMap({
  latitude,
  longitude,
  surveyNumber = "",
  boundaryGeojson,
  ownerName = "Not provided",
  areaAcres,
  onParcelSelect,
}: LandMapProps) {
  const boundary = useMemo(
    () => parseBoundary(boundaryGeojson),
    [boundaryGeojson]
  );

  const [sentinelMapName, setSentinelMapName] = useState<string | null>(
    null
  );

  const [showSentinel, setShowSentinel] = useState(false);
  const [sentinelLoading, setSentinelLoading] = useState(false);
  const [sentinelError, setSentinelError] = useState("");
  const [sentinelOpacity, setSentinelOpacity] = useState(65);

  const hasCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude !== undefined &&
    longitude !== undefined;

  const center: [number, number] = hasCoordinates
    ? [latitude!, longitude!]
    : [13.0827, 77.5913];

  const area =
    areaAcres !== undefined && areaAcres !== null
      ? `${areaAcres} acres`
      : "Not provided";

  const handleSelect = () => {
    onParcelSelect?.({
      surveyNumber,
      owner: ownerName,
      area,
      landType: "Agricultural",
    });
  };

  const handleSentinelToggle = async () => {
    if (sentinelLoading) return;

    if (sentinelMapName) {
      setShowSentinel((current) => !current);
      return;
    }

    try {
      setSentinelLoading(true);
      setSentinelError("");

      const result = await createSentinelMap();

      setSentinelMapName(result.mapName);
      setShowSentinel(true);
    } catch (error) {
      console.error("Sentinel-2 loading failed:", error);

      setSentinelError(
        error instanceof Error
          ? error.message
          : "Unable to load Sentinel-2 imagery."
      );
    } finally {
      setSentinelLoading(false);
    }
  };

  return (
    <div
      className="land-map-wrapper"
      style={{ position: "relative" }}
    >
      {/* Satellite layer controls */}
      <div
        style={{
          position: "absolute",
          zIndex: 1000,
          top: "15px",
          right: "15px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          width: "220px",
        }}
      >
        <div
          style={{
            background: "rgba(15, 23, 42, 0.94)",
            color: "#ffffff",
            padding: "13px",
            borderRadius: "12px",
            border: "1px solid rgba(255,255,255,0.16)",
            boxShadow: "0 4px 18px rgba(0,0,0,0.25)",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              opacity: 0.7,
              marginBottom: 9,
            }}
          >
            MAP IMAGERY
          </div>

          <div
            style={{
              fontSize: "13px",
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            <span style={{ color: "#4ade80" }}>●</span> Esri Satellite

            <span
              style={{
                float: "right",
                fontSize: "10px",
                opacity: 0.7,
              }}
            >
              BASE MAP
            </span>
          </div>

          <button
            type="button"
            onClick={handleSentinelToggle}
            disabled={sentinelLoading}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid #22c55e",
              background: showSentinel ? "#166534" : "#14532d",
              color: "#ffffff",
              fontWeight: 600,
              cursor: sentinelLoading ? "wait" : "pointer",
              opacity: sentinelLoading ? 0.7 : 1,
            }}
          >
            {sentinelLoading
              ? "Loading Sentinel-2..."
              : showSentinel
                ? "✓ Sentinel-2 Enabled"
                : "＋ Enable Sentinel-2"}
          </button>

          {showSentinel && (
            <div style={{ marginTop: 13 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "11px",
                  marginBottom: 7,
                }}
              >
                <span>Overlay opacity</span>
                <strong>{sentinelOpacity}%</strong>
              </div>

              <input
                type="range"
                min="0"
                max="100"
                value={sentinelOpacity}
                onChange={(event) =>
                  setSentinelOpacity(Number(event.target.value))
                }
                style={{
                  width: "100%",
                  accentColor: "#4ade80",
                }}
                aria-label="Sentinel-2 overlay opacity"
              />
            </div>
          )}

          {sentinelError && (
            <div
              role="alert"
              style={{
                marginTop: 10,
                padding: 9,
                borderRadius: 7,
                background: "#7f1d1d",
                color: "#fee2e2",
                fontSize: "11px",
              }}
            >
              {sentinelError}
            </div>
          )}
        </div>
      </div>

      <MapContainer
        center={center}
        zoom={hasCoordinates ? 17 : 13}
        scrollWheelZoom={true}
        zoomControl={true}
        preferCanvas={true}
        className="land-map-leaflet"
      >
        {/* Default Esri satellite imagery */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution="Tiles &copy; Esri and its imagery providers"
          maxZoom={19}
          maxNativeZoom={19}
          tileSize={256}
          keepBuffer={4}
          updateWhenIdle={false}
          updateWhenZooming={false}
        />

        {/* Geographic labels */}
        <TileLayer
          url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          attribution="Labels &copy; Esri"
          maxZoom={19}
          maxNativeZoom={19}
          tileSize={256}
          opacity={1}
          pane="overlayPane"
        />

        {/* Optional Google Earth Engine Sentinel-2 imagery */}
        {showSentinel && sentinelMapName && (
          <SentinelTileLayer
            mapName={sentinelMapName}
            opacity={sentinelOpacity / 100}
          />
        )}

        <MapResizeHandler />

        <BoundaryZoom
          boundary={boundary}
          latitude={latitude}
          longitude={longitude}
          surveyNumber={surveyNumber}
        />

        {/* Selected parcel boundary */}
        {boundary && (
          <GeoJSON
            key={`${surveyNumber}-${JSON.stringify(boundary)}`}
            data={boundary}
            style={() => ({
              color: "#fa1515",
              weight: 1,
              opacity: 1,
              fillColor: "#f60901",
              fillOpacity: 0.15,
            })}
            eventHandlers={{
              click: handleSelect,
            }}
            onEachFeature={(feature, layer) => {
              const properties = feature.properties ?? {};

              const owner = escapeHtml(
                String(properties.owner_name ?? ownerName)
              );

              const safeSurveyNumber = escapeHtml(
                surveyNumber || "Not provided"
              );

              const safeArea = escapeHtml(area);

              layer.bindPopup(`
                <div class="land-map-popup">
                  <strong>Survey No. ${safeSurveyNumber}</strong>
                  <p>Owner: ${owner}</p>
                  <p>Area: ${safeArea}</p>
                </div>
              `);

              layer.bindTooltip(
                `Survey No. ${safeSurveyNumber}`,
                { sticky: true }
              );
            }}
          />
        )}
      </MapContainer>

      {/* Parcel information card */}
      <div className="land-map-info">
        <div className="land-map-info-label">LAND PARCEL</div>

        <strong>
          Survey No. {surveyNumber || "Not provided"}
        </strong>

        <div>Owner: {ownerName}</div>
        <div>Area: {area}</div>

        {!boundary && (
          <div className="land-map-warning">
            Valid boundary coordinates are unavailable.
          </div>
        )}
      </div>
    </div>
  );
}
