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

  const { data: existing, error: findError } = await supabase
    .from("localities")
    .select("id")
    .ilike("name", name)
    .ilike("city", city)
    .maybeSingle();

  if (findError) throw findError;
  if (existing?.id) return existing.id;

  const { data: created, error: insertError } = await supabase
    .from("localities")
    .upsert(
      { name, city },
      { onConflict: "name,city", ignoreDuplicates: false },
    )
    .select("id")
    .single();

  if (insertError) throw insertError;
  return created.id;
}
