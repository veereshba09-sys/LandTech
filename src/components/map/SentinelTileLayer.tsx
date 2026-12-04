
import { useEffect } from "react";
import {
  GridLayer,
  type Coords,
  type DoneCallback,
} from "leaflet";
import { useMap } from "react-leaflet";
import { supabase } from "../../lib/supabaseClient";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

interface SentinelTileLayerProps {
  mapName: string;
  opacity?: number;
}

class AuthenticatedEarthEngineLayer extends GridLayer {
  private urlTemplate: string;
  private accessToken: string;

  constructor(
    urlTemplate: string,
    accessToken: string,
    opacity: number
  ) {
    super({
      tileSize: 256,
      maxZoom: 22,
      opacity,
      keepBuffer: 2,
      updateWhenIdle: true,
    });

    this.urlTemplate = urlTemplate;
    this.accessToken = accessToken;
  }

  createTile(coords: Coords, done: DoneCallback): HTMLElement {
    const tile = document.createElement("img");

    tile.alt = "";
    tile.setAttribute("role", "presentation");

    const url = this.urlTemplate
      .replace("{z}", String(coords.z))
      .replace("{x}", String(coords.x))
      .replace("{y}", String(coords.y));

    fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${this.accessToken}`,
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Satellite tile error: ${response.status}`);
        }

        return response.blob();
      })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);

        tile.onload = () => {
          URL.revokeObjectURL(objectUrl);
          done(undefined, tile);
        };

        tile.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          done(new Error("Could not display satellite tile."), tile);
        };

        tile.src = objectUrl;
      })
      .catch((error) => {
        console.error("Sentinel-2 tile loading failed:", error);

        done(
          error instanceof Error
            ? error
            : new Error("Tile request failed"),
          tile
        );
      });

    return tile;
  }
}

export default function SentinelTileLayer({
  mapName,
  opacity = 0.65,
}: SentinelTileLayerProps) {
  const map = useMap();

  useEffect(() => {
    let layer: AuthenticatedEarthEngineLayer | null = null;
    let cancelled = false;

    async function addSatelliteLayer() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error || !data.session) {
          console.error("Sign in is required to load satellite tiles.");
          return;
        }

        if (!SUPABASE_URL || !SUPABASE_KEY) {
          throw new Error("Supabase configuration is missing.");
        }

        const tileUrl =
          `${SUPABASE_URL}/functions/v1/earth-engine` +
          `?action=tile&mapName=${encodeURIComponent(mapName)}` +
          "&z={z}&x={x}&y={y}";

        const newLayer = new AuthenticatedEarthEngineLayer(
          tileUrl,
          data.session.access_token,
          opacity
        );

        if (!cancelled) {
          layer = newLayer;
          layer.addTo(map);
        }
      } catch (error) {
        console.error("Could not initialize Sentinel-2 layer:", error);
      }
    }

    void addSatelliteLayer();

    return () => {
      cancelled = true;

      if (layer) {
        map.removeLayer(layer);
      }
    };
  }, [map, mapName, opacity]);

  return null;
}
