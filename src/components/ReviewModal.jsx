import { useState } from "react";
import { FiStar, FiX } from "react-icons/fi";
import { supabase } from "../lib/supabaseClient";
import { useToast } from "../context/ToastContext";
import { toFriendlyError } from "../lib/friendlyError";

export default function ReviewModal({
  isOpen,
  request,
  role, // "borrower" | "lender"
  onClose,
  onSubmitted,
}) {
  const { showToast } = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !request) return null;

  const counterpartyName =
    role === "borrower"
      ? request.items?.profiles?.full_name || "the lender"
      : request.profiles?.full_name || "the borrower";

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { error } = await supabase.rpc("submit_borrow_review", {
        p_borrow_request_id: request.id,
        p_rating: rating,
        p_comment: comment.trim() || null,
      });

      if (error) throw error;

      showToast("Thanks—your review has been saved.", "success");
      setComment("");
      setRating(5);
      onSubmitted?.();
      onClose?.();
    } catch (err) {
      console.error("Review submit error:", err);
      showToast(
        toFriendlyError(err, "Could not save your review. Please try again."),
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16221B]/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#FAF8F4] border border-[#E2DDD3] shadow-2xl p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close review modal"
          className="absolute right-4 top-4 h-9 w-9 rounded-full bg-[#EFEBE3] text-[#4E4A42] hover:bg-[#E2DDD3] flex items-center justify-center cursor-pointer"
        >
          <FiX className="h-4 w-4" />
        </button>

        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B85D3B]">
          Return feedback
        </p>
        <h2 className="mt-1 font-serif text-2xl font-medium text-[#1B2A22]">
          How was your experience?
        </h2>
        <p className="mt-1 text-xs text-[#6B675E]">
          Rate{" "}
          <span className="font-semibold text-[#1B2A22]">
            {counterpartyName}
          </span>{" "}
          for{" "}
          <span className="font-semibold text-[#1B2A22]">
            {request.items?.title || "this item"}
          </span>
          .
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`Rate ${value} out of 5`}
                className={`h-10 w-10 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                  value <= rating
                    ? "border-[#B85D3B] bg-[#FDF2EF] text-[#B85D3B]"
                    : "border-[#DBD5CA] bg-white text-[#9A9387]"
                }`}
              >
                <FiStar className="h-4.5 w-4.5 fill-current" />
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A564E] mb-1.5">
              Notes (optional)
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                role === "borrower"
                  ? "Was the pickup smooth and the item in good shape?"
                  : "Was the item returned on time and in good condition?"
              }
              className="w-full rounded-xl border border-[#DBD5CA] bg-white px-3.5 py-2.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#DBD5CA] bg-white px-4 py-2 text-xs font-semibold text-[#4E4A42] cursor-pointer"
            >
              Skip
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#1B2A22] px-5 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? "Saving..." : "Submit review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
