import { useEffect, useState } from "react";
import { FiUploadCloud, FiX } from "react-icons/fi";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { isValidPhoneNumber } from "../lib/phoneNumber";
import { resolveOrCreateLocality } from "../lib/locality";
import {
  MAX_BORROW_DAYS,
  MAX_DEPOSIT,
  validateItemForm,
} from "../lib/validators";
import { toFriendlyError } from "../lib/friendlyError";

const CATEGORIES = [
  { value: "tools", label: "Tools" },
  { value: "ladders_outdoor", label: "Ladders & Outdoor" },
  { value: "books_media", label: "Books & Media" },
  { value: "camping_travel", label: "Camping & Travel" },
  { value: "kitchen_appliances", label: "Kitchen Appliances" },
  { value: "other", label: "Other" },
];

const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "like_new", label: "Like New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
];

export default function AddItemModal({
  isOpen,
  onClose,
  onCreated,
  onGoToAccount,
}) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [localities, setLocalities] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("tools");
  const [condition, setCondition] = useState("good");
  const [localityName, setLocalityName] = useState("");
  const [localityCity, setLocalityCity] = useState("");
  const [depositAmount, setDepositAmount] = useState("0");
  const [maxBorrowDays, setMaxBorrowDays] = useState("7");
  const [borrowingConditions, setBorrowingConditions] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    supabase
      .from("localities")
      .select("id, name, city")
      .order("name")
      .then(({ data }) => {
        if (data) {
          setLocalities(data);
          const match = data.find((l) => l.id === profile?.locality_id);
          if (match) {
            setLocalityName((prev) => prev || match.name);
            setLocalityCity((prev) => prev || match.city);
          }
        }
      });
  }, [isOpen, profile?.locality_id]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview("");
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  if (!isOpen) return null;

  function resetForm() {
    setTitle("");
    setDescription("");
    setCategory("tools");
    setCondition("good");
    setDepositAmount("0");
    setMaxBorrowDays("7");
    setBorrowingConditions("");
    setPhotoFile(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) return;

    if (!isValidPhoneNumber(profile?.phone_number)) {
      showToast(
        "Add a valid phone number in Account before listing an item.",
        "error",
      );
      onGoToAccount?.();
      return;
    }

    if (!localityName.trim() || !localityCity.trim()) {
      showToast("Please enter both a locality and a city.", "error");
      return;
    }

    const validationError = validateItemForm({
      title,
      description,
      localityId: "pending",
      depositAmount,
      maxBorrowDays,
    });
    if (validationError) {
      showToast(validationError, "error");
      return;
    }

    setSubmitting(true);

    try {
      const resolvedLocalityId = await resolveOrCreateLocality(
        localityName,
        localityCity,
      );

      const { data: newItem, error: itemError } = await supabase
        .from("items")
        .insert({
          owner_id: user.id,
          locality_id: resolvedLocalityId,
          title: title.trim(),
          description: description.trim(),
          category,
          condition,
          deposit_amount: Number(depositAmount) || 0,
          max_borrow_days: maxBorrowDays ? Number(maxBorrowDays) : null,
          borrowing_conditions: borrowingConditions.trim() || null,
          is_active: true,
        })
        .select()
        .single();

      if (itemError) throw itemError;

      if (photoFile) {
        const ext = photoFile.name.split(".").pop();
        const fileName = `${Date.now()}.${ext}`;
        const storagePath = `${user.id}/${newItem.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("item-photos")
          .upload(storagePath, photoFile, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { error: photoRowError } = await supabase
          .from("item_photos")
          .insert({
            item_id: newItem.id,
            storage_path: storagePath,
            display_order: 0,
          });

        if (photoRowError) throw photoRowError;
      }

      resetForm();
      showToast("Your item is now live in the catalog.", "success");
      onCreated?.();
      onClose?.();
    } catch (err) {
      console.error("AddItemModal submit error:", err);
      showToast(
        toFriendlyError(
          err,
          "Could not publish your listing. Please try again.",
        ),
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16221B]/65 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#FAF8F4] border border-[#E2DDD3] shadow-2xl p-6 sm:p-9 my-auto animate-modal-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 h-9 w-9 rounded-full bg-[#EFEBE3] text-[#4E4A42] hover:bg-[#E2DDD3] flex items-center justify-center transition cursor-pointer"
          aria-label="Close modal"
        >
          <FiX className="h-4 w-4" />
        </button>

        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B85D3B]">
          Share with your street
        </p>
        <h2 className="mt-1 font-serif text-3xl font-medium text-[#1B2A22]">
          List an item
        </h2>
        <p className="mt-1 text-sm text-[#6B675E]">
          A quick photo and honest description go a long way.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D3CCC0] bg-[#F2EFE9]/70 hover:bg-[#ECE8DF] p-5 cursor-pointer transition">
            {photoPreview ? (
              <div className="flex items-center gap-4 w-full">
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="h-20 w-24 rounded-xl object-cover border border-[#DBD5CA]"
                />
                <div className="text-left min-w-0">
                  <p className="text-sm font-semibold text-[#1B2A22] truncate">
                    {photoFile.name}
                  </p>
                  <p className="text-xs text-[#B85D3B] mt-0.5">
                    Click to swap photo
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-2">
                <div className="mx-auto h-11 w-11 rounded-full bg-white flex items-center justify-center text-[#1B2A22] shadow-xs">
                  <FiUploadCloud className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#1B2A22]">
                  Add a photo of your item
                </p>
                <p className="text-xs text-[#7D786E] mt-0.5">
                  PNG, JPG or WEBP
                </p>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Item name
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Bosch Cordless Power Drill"
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1B2A22] focus:ring-2 focus:ring-[#1B2A22]/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
              >
                {CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Locality
              </label>
              <input
                type="text"
                required
                list="item-locality-suggestions"
                value={localityName}
                onChange={(e) => setLocalityName(e.target.value)}
                placeholder="e.g., Beltola, Ulubari"
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
              />
              <datalist id="item-locality-suggestions">
                {[...new Set(localities.map((l) => l.name))].map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                City
              </label>
              <input
                type="text"
                required
                list="item-city-suggestions"
                value={localityCity}
                onChange={(e) => setLocalityCity(e.target.value)}
                placeholder="e.g., Guwahati"
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
              />
              <datalist id="item-city-suggestions">
                {[...new Set(localities.map((l) => l.city))].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Deposit (₹)
              </label>
              <input
                type="number"
                min="0"
                max={MAX_DEPOSIT}
                step="50"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Max days
              </label>
              <input
                type="number"
                min="1"
                max={MAX_BORROW_DAYS}
                value={maxBorrowDays}
                onChange={(e) => setMaxBorrowDays(e.target.value)}
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Description
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's included, any quirks, and what it's great for..."
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1B2A22] focus:ring-2 focus:ring-[#1B2A22]/10"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Pickup notes (optional)
              </label>
              <input
                type="text"
                value={borrowingConditions}
                onChange={(e) => setBorrowingConditions(e.target.value)}
                placeholder="e.g., Weekends after 10am, return with charger"
                className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DBD5CA] px-5 py-2.5 text-sm font-medium text-[#4E4A42] hover:bg-[#EFEBE3] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                submitting || !localityName.trim() || !localityCity.trim()
              }
              className="rounded-xl bg-[#1B2A22] px-6 py-2.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#2A3F33] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? "Publishing..." : "Publish listing"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
