import { useEffect, useState } from "react";
import {
  FiArrowUpRight,
  FiCheckCircle,
  FiInbox,
  FiLock,
  FiLogOut,
  FiMail,
  FiMapPin,
  FiPackage,
  FiPlus,
  FiRepeat,
  FiSave,
  FiShield,
  FiUser,
} from "react-icons/fi";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { isValidPhoneNumber } from "../lib/phoneNumber";
import { resolveOrCreateLocality } from "../lib/locality";
import { validateProfileForm } from "../lib/validators";
import { toFriendlyError } from "../lib/friendlyError";

export default function AccountPage({
  onOpenAddItem,
  onGoToBrowse,
  onGoToRequests,
}) {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [localities, setLocalities] = useState([]);
  const [fullName, setFullName] = useState("");
  const [localityName, setLocalityName] = useState("");
  const [localityCity, setLocalityCity] = useState("");
  const [bio, setBio] = useState("");
  const [homePlace, setHomePlace] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [preferredPickupTime, setPreferredPickupTime] = useState("");
  const [preferredReturnTime, setPreferredReturnTime] = useState("");

  const [stats, setStats] = useState({
    listedCount: 0,
    incomingCount: 0,
    borrowsCount: 0,
  });

  const [saving, setSaving] = useState(false);

  // Re-fetch latest profile whenever AccountPage mounts for the signed-in user
  useEffect(() => {
    if (user?.id) {
      refreshProfile();
    }
  }, [user?.id, refreshProfile]);

  useEffect(() => {
    supabase
      .from("localities")
      .select("id, name, city")
      .order("name")
      .then(({ data }) => {
        if (data) setLocalities(data);
      });
  }, []);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || "");
    setBio(profile.bio || "");
    setHomePlace(profile.home_place || "");
    setPhoneNumber(profile.phone_number || "");
    setPreferredPickupTime(profile.preferred_pickup_time?.slice(0, 5) || "");
    setPreferredReturnTime(profile.preferred_return_time?.slice(0, 5) || "");
  }, [profile]);

  useEffect(() => {
    if (!profile?.locality_id || !localities.length) return;
    const match = localities.find((l) => l.id === profile.locality_id);
    if (match) {
      setLocalityName(match.name || "");
      setLocalityCity(match.city || "");
    }
  }, [profile?.locality_id, localities]);

  useEffect(() => {
    if (!user) return;

    async function loadStats() {
      const [{ data: myItems }, { count: borrowsCount }] = await Promise.all([
        supabase.from("items").select("id").eq("owner_id", user.id),
        supabase
          .from("borrow_requests")
          .select("id", { count: "exact", head: true })
          .eq("borrower_id", user.id),
      ]);

      const itemIds = (myItems || []).map((i) => i.id);
      let incomingCount = 0;

      if (itemIds.length > 0) {
        const { count } = await supabase
          .from("borrow_requests")
          .select("id", { count: "exact", head: true })
          .in("item_id", itemIds);
        incomingCount = count || 0;
      }

      setStats({
        listedCount: itemIds.length,
        incomingCount,
        borrowsCount: borrowsCount || 0,
      });
    }

    loadStats();
  }, [user?.id]);

  async function handleSave(e) {
    e.preventDefault();
    if (!user) return;

    const validationError = validateProfileForm({ fullName, phoneNumber });
    if (validationError) {
      showToast(validationError, "error");
      return;
    }

    const hasLocalityInput = localityName.trim() || localityCity.trim();
    if (hasLocalityInput && (!localityName.trim() || !localityCity.trim())) {
      showToast("Please enter both a locality and a city.", "error");
      return;
    }

    setSaving(true);
    try {
      let resolvedLocalityId = null;
      if (hasLocalityInput) {
        resolvedLocalityId = await resolveOrCreateLocality(
          localityName,
          localityCity,
        );
      }

      const { data: savedProfile, error } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: fullName.trim() || null,
            locality_id: resolvedLocalityId,
            bio: bio.trim() || null,
            home_place: homePlace.trim() || null,
            phone_number: phoneNumber.trim(),
            preferred_pickup_time: preferredPickupTime || null,
            preferred_return_time: preferredReturnTime || null,
          },
          { onConflict: "id" },
        )
        .select()
        .single();

      if (error) throw error;

      if (savedProfile) {
        setFullName(savedProfile.full_name || "");
        setBio(savedProfile.bio || "");
        setHomePlace(savedProfile.home_place || "");
        setPhoneNumber(savedProfile.phone_number || "");
        setPreferredPickupTime(
          savedProfile.preferred_pickup_time?.slice(0, 5) || "",
        );
        setPreferredReturnTime(
          savedProfile.preferred_return_time?.slice(0, 5) || "",
        );
      }

      await refreshProfile();
      const { data: updatedLocalities } = await supabase
        .from("localities")
        .select("id, name, city")
        .order("name");
      if (updatedLocalities) setLocalities(updatedLocalities);

      showToast("Your profile and handoff preferences are saved.", "success");
    } catch (err) {
      console.error("Profile save error:", err);
      showToast(
        toFriendlyError(err, "Could not save your profile. Please try again."),
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  const displayName =
    profile?.full_name || fullName.trim() || "KinKit neighbour";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const currentLocalityLabel =
    localityName.trim() && localityCity.trim()
      ? `${localityName.trim()}, ${localityCity.trim()}`
      : "";

  const profileChecklist = [
    { label: "Full name", complete: Boolean(fullName.trim()) },
    {
      label: "Home locality & city",
      complete: Boolean(localityName.trim() && localityCity.trim()),
    },
    {
      label: "Valid phone number",
      complete: isValidPhoneNumber(phoneNumber),
    },
    { label: "Neighbourhood / residence", complete: Boolean(homePlace.trim()) },
    { label: "Short introduction", complete: Boolean(bio.trim()) },
  ];

  const completedProfileFields = profileChecklist.filter(
    (field) => field.complete,
  ).length;
  const profileCompletion = Math.round(
    (completedProfileFields / profileChecklist.length) * 100,
  );
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      })
    : "Recently joined";

  return (
    <div className="w-full min-h-screen bg-[#F6F3ED] animate-page-enter">
      <section className="w-full border-b border-[#E2DDD3] bg-[#FAF8F4]">
        <div className="mx-auto w-full max-w-7xl px-6 py-10 sm:px-10 lg:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="h-18 w-18 sm:h-20 sm:w-20 shrink-0 rounded-2xl bg-[#1B2A22] text-[#FAF8F4] flex items-center justify-center font-serif text-2xl sm:text-3xl font-medium shadow-sm">
                  {initials || "K"}
                </div>
                <span
                  title={
                    profile?.is_suspended
                      ? "Account restricted"
                      : "Account active"
                  }
                  className={`absolute -bottom-1 -right-1 h-4.5 w-4.5 rounded-full border-2 border-[#FAF8F4] ${
                    profile?.is_suspended ? "bg-[#9A3A28]" : "bg-[#2F6B48]"
                  }`}
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A5945]">
                    Your account
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                      profile?.is_suspended
                        ? "border-[#E6B8AE] bg-[#FDF2EF] text-[#9A3A28]"
                        : "border-[#C4DACB] bg-[#ECF4EE] text-[#244C34]"
                    }`}
                  >
                    {profile?.is_suspended ? (
                      <FiLock className="h-3 w-3" />
                    ) : (
                      <FiCheckCircle className="h-3 w-3" />
                    )}
                    {profile?.is_suspended ? "Suspended" : "Active"}
                  </span>
                </div>

                <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1B2A22] sm:text-4xl">
                  {displayName}
                </h1>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#635F56]">
                  <span className="inline-flex items-center gap-1.5">
                    <FiMail className="h-3.5 w-3.5 text-[#B85D3B]" />
                    <span className="break-all">{user.email}</span>
                  </span>
                  {currentLocalityLabel && (
                    <span className="inline-flex items-center gap-1.5">
                      <FiMapPin className="h-3.5 w-3.5 text-[#5B7062]" />
                      {currentLocalityLabel}
                    </span>
                  )}
                  <span className="text-[#8A857B]">Joined {memberSince}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onGoToRequests}
                className="cursor-pointer rounded-full border border-[#D8D0C2] bg-white px-5 py-2.5 text-xs font-semibold text-[#1B2A22] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F2EFE9] hover:shadow-sm"
              >
                View requests
              </button>
              <button
                type="button"
                onClick={onOpenAddItem}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B85D3B] hover:shadow-sm"
              >
                <FiPlus className="h-3.5 w-3.5" />
                List an item
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl space-y-8 px-6 py-8 sm:px-10 lg:py-10">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={onGoToBrowse}
            className="group flex cursor-pointer items-center justify-between rounded-2xl border border-[#E2DDD3] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1B2A22]/30 hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-[#F2EFE9] text-[#1B2A22] group-hover:bg-[#1B2A22] group-hover:text-[#FAF8F4] flex items-center justify-center transition-colors">
                <FiPackage className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D786E]">
                  Items listed
                </p>
                <p className="text-xs text-[#8A857B] mt-0.5">Shared locally</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-3xl font-medium text-[#1B2A22]">
                {stats.listedCount}
              </span>
              <FiArrowUpRight className="h-4 w-4 text-[#B85D3B] opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </button>

          <button
            type="button"
            onClick={onGoToRequests}
            className="group flex cursor-pointer items-center justify-between rounded-2xl border border-[#E2DDD3] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B85D3B]/40 hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-[#FDF2EF] text-[#B85D3B] group-hover:bg-[#B85D3B] group-hover:text-white flex items-center justify-center transition-colors">
                <FiInbox className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D786E]">
                  Incoming
                </p>
                <p className="text-xs text-[#8A857B] mt-0.5">Borrow requests</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-3xl font-medium text-[#1B2A22]">
                {stats.incomingCount}
              </span>
              <FiArrowUpRight className="h-4 w-4 text-[#B85D3B] opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </button>

          <button
            type="button"
            onClick={onGoToRequests}
            className="group flex cursor-pointer items-center justify-between rounded-2xl border border-[#E2DDD3] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#244C34]/40 hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-[#ECF4EE] text-[#244C34] group-hover:bg-[#244C34] group-hover:text-white flex items-center justify-center transition-colors">
                <FiRepeat className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D786E]">
                  Borrowed
                </p>
                <p className="text-xs text-[#8A857B] mt-0.5">
                  Active &amp; past
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-3xl font-medium text-[#1B2A22]">
                {stats.borrowsCount}
              </span>
              <FiArrowUpRight className="h-4 w-4 text-[#B85D3B] opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          <form onSubmit={handleSave} className="lg:col-span-8 space-y-6">
            <div className="overflow-hidden rounded-2xl border border-[#E2DDD3] bg-white shadow-[0_2px_8px_rgba(27,42,34,0.035)]">
              <div className="border-b border-[#F0ECE4] px-6 py-5 sm:px-8">
                <h2 className="font-serif text-xl font-medium text-[#1B2A22]">
                  Neighbour profile
                </h2>
                <p className="mt-0.5 text-xs text-[#6B675E]">
                  The basics neighbours use to recognise and coordinate with
                  you.
                </p>
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
                    Full name
                  </label>
                  <div className="relative">
                    <FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A857B] pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] pl-10 pr-4 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
                    Home locality
                  </label>
                  <div className="relative">
                    <FiMapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A857B] pointer-events-none" />
                    <input
                      type="text"
                      list="account-locality-suggestions"
                      value={localityName}
                      onChange={(e) => setLocalityName(e.target.value)}
                      placeholder="e.g., Beltola, Ulubari, Indiranagar"
                      className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] pl-10 pr-4 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition"
                    />
                    <datalist id="account-locality-suggestions">
                      {[...new Set(localities.map((l) => l.name))].map((n) => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    list="account-city-suggestions"
                    value={localityCity}
                    onChange={(e) => setLocalityCity(e.target.value)}
                    placeholder="e.g., Guwahati"
                    className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition"
                  />
                  <datalist id="account-city-suggestions">
                    {[...new Set(localities.map((l) => l.city))].map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E]">
                      Short bio
                    </label>
                    <span className="text-[11px] text-[#9A9387]">
                      {bio.length} chars
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="A quick hello — e.g., DIY enthusiast, weekend camper, happy to share tools with the block."
                    className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition resize-y"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E2DDD3] bg-white shadow-[0_2px_8px_rgba(27,42,34,0.035)]">
              <div className="border-b border-[#F0ECE4] px-6 py-5 sm:px-8 flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#1B2A22]">
                    Handoff preferences
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B675E]">
                    Set the times that work best for collecting and returning
                    shared items.
                  </p>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#F2EFE9] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5B7062]">
                  <FiLock className="h-3 w-3" />
                  Private
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2 sm:p-8">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
                    Phone number (required)
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    minLength={7}
                    maxLength={20}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="e.g., +91 98765 43210"
                    className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition"
                  />
                  <p className="mt-1.5 text-xs text-[#7D786E]">
                    Required to list or borrow. Prefilled in the handoff plan
                    when you approve a request.
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
                    Place where you live
                  </label>
                  <input
                    type="text"
                    value={homePlace}
                    onChange={(e) => setHomePlace(e.target.value)}
                    placeholder="e.g., Beltola Residency"
                    className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition"
                  />
                  <p className="mt-1.5 text-xs text-[#7D786E]">
                    Enter your area or residence, not your full street address.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
                    Preferred pickup time
                  </label>
                  <input
                    type="time"
                    value={preferredPickupTime}
                    onChange={(e) => setPreferredPickupTime(e.target.value)}
                    className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
                    Preferred return time
                  </label>
                  <input
                    type="time"
                    value={preferredReturnTime}
                    onChange={(e) => setPreferredReturnTime(e.target.value)}
                    className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22] focus:bg-white focus:ring-4 focus:ring-[#1B2A22]/8 transition"
                  />
                </div>
              </div>

              <div className="border-t border-[#F0ECE4] bg-[#FAF8F4]/70 px-6 py-4 sm:px-8 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#7D786E]">
                  Save to update your details across KinKit.
                </p>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1B2A22] px-6 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B85D3B] hover:shadow-sm disabled:opacity-50"
                >
                  <FiSave className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>
          </form>

          <aside className="space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-6 shadow-[0_2px_8px_rgba(27,42,34,0.035)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-serif text-lg font-medium text-[#1B2A22]">
                    Profile checklist
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-[#6B675E]">
                    Complete these details to make handoffs effortless.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#F2EFE9] px-2.5 py-1 text-xs font-semibold text-[#4E4A42]">
                  {profileCompletion}%
                </span>
              </div>
              <div
                className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#F0ECE4]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={profileCompletion}
              >
                <div
                  className="h-full rounded-full bg-[#5B7062] transition-all duration-500"
                  style={{ width: `${profileCompletion}%` }}
                />
              </div>
              <ul className="mt-4 space-y-2.5">
                {profileChecklist.map((field) => (
                  <li
                    key={field.label}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-[#5A564E]">{field.label}</span>
                    <span
                      className={
                        field.complete
                          ? "font-medium text-[#426A50]"
                          : "text-[#9A9387]"
                      }
                    >
                      {field.complete ? "Added" : "Missing"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4 rounded-2xl border border-[#1B2A22] bg-[#1B2A22] p-6 text-[#FAF8F4]">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center text-[#E8C4B5]">
                  <FiShield className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-medium leading-tight">
                    Privacy &amp; trust
                  </h3>
                  <p className="text-[11px] text-[#AEB8AF]">
                    Private until approved
                  </p>
                </div>
              </div>

              <p className="text-xs leading-6 text-[#C9C4B8]">
                Only you can edit your profile. Your phone number and preferred
                handoff times are only shared when you approve a borrow request.
              </p>

              <div className="border-t border-white/12 pt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#9BA69E]">Account status</span>
                  <span className="font-semibold text-[#E8C4B5]">
                    {profile?.is_suspended ? "Suspended" : "Active"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9BA69E]">Email confirmed</span>
                  <span className="font-semibold text-white">
                    {user.email_confirmed_at ? "Yes" : "Pending"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6CFC6] bg-white p-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9A3A28]">
                Session
              </h3>
              <p className="mt-2 text-xs leading-5 text-[#6B675E]">
                Signed in as{" "}
                <span className="font-semibold text-[#1B2A22]">
                  {user.email}
                </span>
              </p>
              <button
                type="button"
                onClick={signOut}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#E6B8AE] bg-[#FDF2EF] hover:bg-[#9A3A28] hover:text-white hover:border-[#9A3A28] text-[#9A3A28] py-2.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                <FiLogOut className="h-3.5 w-3.5" />
                Sign out of KinKit
              </button>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
