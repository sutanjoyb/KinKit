import { useEffect, useState } from "react";
import { FiCalendar, FiMapPin, FiX } from "react-icons/fi";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { isValidPhoneNumber } from "../lib/phoneNumber";

export default function BorrowRequestModal({
  item,
  existingRequest,
  isOpen,
  onClose,
  onRequested,
  onGoToAccount,
}) {
  const { user, profile } = useAuth();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [message, setMessage] = useState("");
  const [ownerHomePlace, setOwnerHomePlace] = useState("");
  const [loadingHomePlace, setLoadingHomePlace] = useState(false);
  const [homePlaceError, setHomePlaceError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const today = new Date().toISOString().split("T")[0];
    setStartDate(existingRequest?.start_date || today);
    setEndDate(existingRequest?.end_date || today);
    setMessage(existingRequest?.borrower_message || "");
    setErrorMsg("");
  }, [isOpen, item?.id, existingRequest?.id]);

  useEffect(() => {
    if (!isOpen || !item?.owner_id) return;

    let isCurrentRequest = true;
    setOwnerHomePlace("");
    setHomePlaceError("");
    setLoadingHomePlace(true);

    async function loadOwnerHomePlace() {
      const { data, error } = await supabase
        .from("profiles")
        .select("home_place")
        .eq("id", item.owner_id)
        .maybeSingle();

      if (!isCurrentRequest) return;
      if (error) {
        setHomePlaceError(`Could not load the owner's place: ${error.message}`);
      } else {
        setOwnerHomePlace(data?.home_place || "");
      }
      setLoadingHomePlace(false);
    }

    loadOwnerHomePlace();
    return () => {
      isCurrentRequest = false;
    };
  }, [isOpen, item?.owner_id]);

  if (!isOpen || !item) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) return;

    if (!isValidPhoneNumber(profile?.phone_number)) {
      setErrorMsg(
        "Add a valid phone number to your profile before requesting to borrow.",
      );
      return;
    }

    if (endDate < startDate) {
      setErrorMsg("Return date needs to be on or after the start date.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const requestValues = {
        start_date: startDate,
        end_date: endDate,
        due_date: endDate,
        deposit_agreed: Number(item.deposit_amount) || 0,
        borrower_message: message.trim() || null,
      };

      if (existingRequest?.status === "pending") {
        const { data, error } = await supabase
          .from("borrow_requests")
          .update(requestValues)
          .eq("id", existingRequest.id)
          .eq("borrower_id", user.id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          throw new Error(
            "This request is no longer pending. Please refresh and try again.",
          );
        }
      } else {
        const { error } = await supabase.from("borrow_requests").insert({
          ...requestValues,
          item_id: item.id,
          borrower_id: user.id,
          status: "pending",
        });

        if (error) throw error;
      }

      onRequested?.();
      onClose?.();
    } catch (err) {
      setErrorMsg(err.message || "Could not save your borrow request.");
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
      <div className="relative w-full max-w-lg rounded-3xl bg-[#FAF8F4] border border-[#E2DDD3] shadow-2xl p-6 sm:p-8 my-auto animate-modal-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 h-9 w-9 rounded-full bg-[#EFEBE3] text-[#4E4A42] hover:bg-[#E2DDD3] flex items-center justify-center transition cursor-pointer"
          aria-label="Close modal"
        >
          <FiX className="h-4 w-4" />
        </button>

        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B85D3B]">
          {existingRequest?.status === "pending"
            ? "Update your request"
            : "Send a request"}
        </p>
        <h2 className="mt-1 font-serif text-2xl font-medium text-[#1B2A22]">
          {item.title}
        </h2>
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#6B675E]">
          <span className="inline-flex items-center gap-1">
            <FiMapPin className="h-3.5 w-3.5 text-[#5B7062]" />
            {item.localities?.name || "Local"}
          </span>
          {loadingHomePlace ? (
            <span className="inline-flex items-center gap-1">
              <FiMapPin className="h-3.5 w-3.5 text-[#5B7062]" />
              Loading owner&apos;s place…
            </span>
          ) : ownerHomePlace ? (
            <span className="inline-flex items-center gap-1">
              <FiMapPin className="h-3.5 w-3.5 text-[#5B7062]" />
              Owner lives in {ownerHomePlace}
            </span>
          ) : null}
          <span className="rounded-full bg-[#F2EFE9] px-2.5 py-0.5 font-medium text-[#1B2A22]">
            {Number(item.deposit_amount) > 0
              ? `₹${item.deposit_amount} refundable deposit`
              : "Free to borrow"}
          </span>
          {item.max_borrow_days && (
            <span>Up to {item.max_borrow_days} days</span>
          )}
        </div>

        {homePlaceError && (
          <p role="alert" className="mt-3 text-xs text-[#9A3A28]">
            {homePlaceError}
          </p>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-[#E6B8AE] bg-[#FDF2EF] px-4 py-2.5 text-sm text-[#9A3A28]">
            {errorMsg}
            {!isValidPhoneNumber(profile?.phone_number) && (
              <button
                type="button"
                onClick={onGoToAccount}
                className="ml-2 font-semibold underline underline-offset-2 cursor-pointer"
              >
                Add it in your profile
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Start date
              </label>
              <div className="relative">
                <FiCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D786E] pointer-events-none" />
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DBD5CA] bg-white pl-10 pr-3 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
                Return date
              </label>
              <div className="relative">
                <FiCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D786E] pointer-events-none" />
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DBD5CA] bg-white pl-10 pr-3 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A564E] mb-1.5">
              Quick note to {item.profiles?.full_name || "the owner"}
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Say hello and mention when you'd like to swing by..."
              className="w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1B2A22]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DBD5CA] px-4 py-2.5 text-sm font-medium text-[#4E4A42] hover:bg-[#EFEBE3] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#1B2A22] px-6 py-2.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#2A3F33] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting
                ? existingRequest?.status === "pending"
                  ? "Updating..."
                  : "Sending..."
                : existingRequest?.status === "pending"
                  ? "Update request"
                  : "Send request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
