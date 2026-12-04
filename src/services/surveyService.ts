
import { supabase } from "../lib/supabaseClient";

export interface SurveyApplication {
  applicant_name: string;
  phone: string;
  survey_number: string;
  village: string;
  taluk: string;
  district: string;
  application_type: "new_survey" | "resurvey";
  reason: string;
  parcel_id?: string | null;
}

// Submit a new survey application
export async function submitSurveyApplication(
  application: SurveyApplication
) {
  // Get the currently logged-in user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Please sign in before submitting an application.");
  }

  // Save the application in Supabase
  // Supabase automatically generates the application number
  const { data, error } = await supabase
    .from("survey_applications")
    .insert({
      ...application,
      applicant_id: user.id,
      status: "submitted",
      owner_approval_status: "pending",
    })
    .select()
    .single();

  if (error) {
    console.error("Application submission failed:", error.message);
    throw new Error(error.message);
  }

  return data;
}

// Retrieve applications submitted by the logged-in user
export async function getMySurveyApplications() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Please sign in to view your applications.");
  }

  const { data, error } = await supabase
    .from("survey_applications")
    .select("*")
    .eq("applicant_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Application retrieval failed:", error.message);
    throw new Error(error.message);
  }

  return data;
}
