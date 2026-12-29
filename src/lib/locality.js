import { supabase } from "./supabaseClient";

export async function resolveOrCreateLocality(rawName, rawCity) {
  const name = (rawName || "").trim();
  const city = (rawCity || "").trim();

  if (name.length < 2) {
    throw new Error("Please enter a locality name.");
  }
  if (city.length < 2) {
    throw new Error("Please enter a city name.");
  }

  // 1. Check if it already exists
  const { data: existing, error: findError } = await supabase
    .from("localities")
    .select("id")
    .ilike("name", name)
    .ilike("city", city)
    .maybeSingle();

  if (findError) throw findError;
  if (existing?.id) return existing.id;

  // 2. Insert without requiring UPDATE privileges
  const { data: created, error: insertError } = await supabase
    .from("localities")
    .insert({ name, city })
    .select("id")
    .single();

  if (insertError) {
    // 23505 = unique violation (race condition or case mismatch)
    if (insertError.code === "23505") {
      const { data: retry, error: retryError } = await supabase
        .from("localities")
        .select("id")
        .ilike("name", name)
        .ilike("city", city)
        .single();
      if (retryError) throw retryError;
      return retry.id;
    }
    throw insertError;
  }

  return created.id;
}
