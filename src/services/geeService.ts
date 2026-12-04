
import { supabase } from "../lib/supabaseClient";

export interface SentinelMapResult {
  success: boolean;
  mapCreated: boolean;
  mapName: string;
  dataset: string;
  startDate: string;
  endDate: string;
  cloudLimit: number;
  bands: string[];
  message: string;
}

export async function createSentinelMap(
  startDate = "2025-01-01",
  endDate = "2025-03-01",
  cloudLimit = 30
): Promise<SentinelMapResult> {
  if (!startDate || !endDate) {
    throw new Error("Please select both satellite imagery dates.");
  }

  if (new Date(startDate) >= new Date(endDate)) {
    throw new Error("End date must be later than start date.");
  }

  if (!Number.isFinite(cloudLimit) || cloudLimit < 0 || cloudLimit > 100) {
    throw new Error("Cloud coverage must be between 0 and 100.");
  }

  const { data, error } = await supabase.functions.invoke(
    "earth-engine",
    {
      body: {
        action: "sentinel-map",
        startDate,
        endDate,
        cloudLimit,
      },
    }
  );

  if (error) {
    console.error("Earth Engine request failed:", error);
    throw new Error(error.message || "Could not create Sentinel-2 map.");
  }

  if (!data?.success || !data?.mapCreated || !data?.mapName) {
    throw new Error(
      data?.message || "Earth Engine did not return a valid map."
    );
  }

  return data as SentinelMapResult;
}
