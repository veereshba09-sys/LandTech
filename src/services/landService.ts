
import { supabase } from "../lib/supabaseClient";

export async function searchLand(surveyNumber: string) {
  const query = surveyNumber.trim();

  if (!query) {
    return null;
  }

  const { data, error } = await supabase
    .from("land_parcels")
    .select("*")
    .ilike("survey_number", query)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Error searching land:", error.message);
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    surveyNumber: data.survey_number,
    village: data.village,
    taluk: data.taluk,
    district: data.district,
    ownerName: data.owner_name,
    areaAcres: data.area_acres,
    surveyDate: data.survey_date,
    verificationStatus: data.verification_status,
    boundaryGeojson: data.boundary_geojson,
  };
}
