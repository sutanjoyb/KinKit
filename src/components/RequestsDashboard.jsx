import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiInbox,
  FiLayers,
  FiLock,
  FiMapPin,
  FiMessageCircle,
  FiRepeat,
  FiShield,
  FiX,
} from "react-icons/fi";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

const REQUESTS_HERO_PHOTO =
  "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=85";
const REQUESTS_HERO_STAMP =
  "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80";
const REQUESTS_HERO_HANDOFF =
  "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=800&q=80";

const STATUS_STYLES = {
  pending: "bg-[#FBF3E4] text-[#9A631A] border-[#EDD6AA]",
  approved: "bg-[#ECF4EE] text-[#244C34] border-[#C4DACB]",
  active: "bg-[#ECF4EE] text-[#244C34] border-[#C4DACB]",
  rejected: "bg-[#FDF2EF] text-[#9A3A28] border-[#E6B8AE]",
  cancelled: "bg-[#F2EFE9] text-[#6B675E] border-[#DDD7CB]",
  returned_by_borrower: "bg-[#EEF3F8] text-[#2A547A] border-[#C6D8E8]",
  completed: "bg-[#1B2A22] text-[#FAF8F4] border-[#1B2A22]",
  disputed: "bg-[#FDF2EF] text-[#9A3A28] border-[#E6B8AE]",
};

const STATUS_LABELS = {
  pending: "Pending",
  approved: "Approved",
  active: "Active",
  rejected: "Rejected",
  cancelled: "Cancelled",
  returned_by_borrower: "Returned",
  completed: "Completed",
  disputed: "Disputed",
};

const HANDOFF_STATUSES = [
  "approved",
  "active",
  "returned_by_borrower",
  "completed",
];

function formatHandoffDateTime(value) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function RequestsDashboard({ refreshKey, onRequestBorrow }) {
  const { user, profile } = useAuth();
  const [tab, setTab] = useState("incoming");
  const [page, setPage] = useState(1);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [approvalRequest, setApprovalRequest] = useState(null);
  const [approvalSubmitting, setApprovalSubmitting] = useState(false);
  const [approvalError, setApprovalError] = useState("");
  const [handoffForm, setHandoffForm] = useState({
    pickup_location: "",
    pickup_at: "",
    return_location: "",
    return_at: "",
    owner_contact_phone: "",
    owner_handoff_note: "",
  });

  const containerRef = useRef(null);

  async function loadRequests() {
    if (!user) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const { data: myBorrows, error: outErr } = await supabase
        .from("borrow_requests")
        .select(
          `
          id,
          item_id,
          borrower_id,
          start_date,
          end_date,
          status,
          borrower_message,
          pickup_location,
          pickup_at,
          return_location,
          return_at,
          owner_contact_phone,
          owner_handoff_note,
          created_at,
          items (
            id,
            title,
            owner_id,
            deposit_amount,
            profiles!items_owner_id_fkey ( full_name, home_place )
          )
        `,
        )
        .eq("borrower_id", user.id)
        .order("created_at", { ascending: false });

      if (outErr) throw outErr;

      const { data: myItems, error: itemsErr } = await supabase
        .from("items")
        .select("id")
        .eq("owner_id", user.id);

      if (itemsErr) throw itemsErr;

      const itemIds = (myItems || []).map((i) => i.id);
      let incomingRows = [];

      if (itemIds.length > 0) {
        const { data: inData, error: inErr } = await supabase
          .from("borrow_requests")
          .select(
            `
            id,
            item_id,
            borrower_id,
            start_date,
            end_date,
            status,
            borrower_message,
            pickup_location,
            pickup_at,
            return_location,
            return_at,
            owner_contact_phone,
            owner_handoff_note,
            created_at,
            items ( id, title, owner_id ),
            profiles!borrow_requests_borrower_id_fkey ( full_name, home_place )
          `,
          )
          .in("item_id", itemIds)
          .order("created_at", { ascending: false });

        if (inErr) throw inErr;
        incomingRows = inData || [];
      }

      setOutgoing(myBorrows || []);
      setIncoming(incomingRows);
    } catch (err) {
      setErrorMsg(err.message || "Could not load requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, [user?.id, refreshKey]);

  async function updateStatus(req, nextStatus) {
    setActionId(req.id);
    setErrorMsg("");

    try {
      if (nextStatus === "completed") {
        const { error } = await supabase.rpc("confirm_borrow_return", {
          p_request_id: req.id,
        });
        if (error) throw error;
        await loadRequests();
        return;
      }

      const payload = { status: nextStatus };
      if (nextStatus === "returned_by_borrower") {
        payload.returned_by_borrower_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from("borrow_requests")
        .update(payload)
        .eq("id", req.id);

      if (error) throw error;
      await loadRequests();
    } catch (err) {
      setErrorMsg(err.message || "Could not update request.");
    } finally {
      setActionId(null);
    }
  }

  function openApprovalForm(req) {
    setApprovalRequest(req);
    setApprovalError("");
    setHandoffForm({
      pickup_location: "",
      pickup_at: `${req.start_date}T${profile?.preferred_pickup_time?.slice(0, 5) || "09:00"}`,
      return_location: "",
      return_at: `${req.end_date}T${profile?.preferred_return_time?.slice(0, 5) || "17:00"}`,
      owner_contact_phone: profile?.phone_number || "",
      owner_handoff_note: "",
    });
  }

  async function approveRequest(event) {
    event.preventDefault();
    if (!approvalRequest) return;

    const pickupTime = new Date(handoffForm.pickup_at);
    const returnTime = new Date(handoffForm.return_at);
    const requestStart = new Date(`${approvalRequest.start_date}T00:00`);
    const requestEnd = new Date(`${approvalRequest.end_date}T23:59`);

    if (
      Number.isNaN(pickupTime.getTime()) ||
      Number.isNaN(returnTime.getTime()) ||
      pickupTime < requestStart ||
      pickupTime > requestEnd ||
      returnTime < pickupTime ||
      returnTime > requestEnd
    ) {
      setApprovalError(
        "Choose pickup and return times within the requested dates, with return after pickup.",
      );
      return;
    }

    setApprovalSubmitting(true);
    setApprovalError("");
    setErrorMsg("");

    let availabilityId;
    try {
      const { data: availability, error: lockError } = await supabase
        .from("item_unavailability")
        .insert({
          item_id: approvalRequest.item_id,
          start_date: approvalRequest.start_date,
          end_date: approvalRequest.end_date,
          reason: "booked",
        })
        .select("id")
        .single();

      if (lockError) {
        if (lockError.code === "23P01") {
          throw new Error(
            "Those dates overlap with another booking or blackout.",
          );
        }
        throw lockError;
      }
      if (!availability?.id) {
        throw new Error("Could not reserve these dates for the booking.");
      }
      availabilityId = availability.id;

      const { data, error } = await supabase
        .from("borrow_requests")
        .update({
          status: "approved",
          pickup_location: handoffForm.pickup_location.trim(),
          pickup_at: pickupTime.toISOString(),
          return_location: handoffForm.return_location.trim(),
          return_at: returnTime.toISOString(),
          owner_contact_phone: handoffForm.owner_contact_phone.trim(),
          owner_handoff_note: handoffForm.owner_handoff_note.trim() || null,
        })
        .eq("id", approvalRequest.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error("This request is no longer pending.");
      }

      setApprovalRequest(null);
      await loadRequests();
    } catch (err) {
      if (availabilityId) {
        const { error: cleanupError } = await supabase
          .from("item_unavailability")
          .delete()
          .eq("id", availabilityId);
        if (cleanupError) {
          setApprovalError(
            `${err.message || "Could not approve request."} The date lock could not be released: ${cleanupError.message}`,
          );
          setApprovalSubmitting(false);
          return;
        }
      }
      setApprovalError(err.message || "Could not approve request.");
    } finally {
      setApprovalSubmitting(false);
    }
  }

  const allRequests = useMemo(
    () => [...incoming, ...outgoing],
    [incoming, outgoing],
  );

  const stats = useMemo(
    () => ({
      pending: allRequests.filter((r) => r.status === "pending").length,
      active: allRequests.filter((r) =>
        ["approved", "active", "returned_by_borrower"].includes(r.status),
      ).length,
      completed: allRequests.filter((r) => r.status === "completed").length,
      total: allRequests.length,
    }),
    [allRequests],
  );

  useLayoutEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".req-hero-stagger", {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.to(".req-float", {
        y: -7,
        duration: 3.3,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.55,
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  useLayoutEffect(() => {
    if (loading || !containerRef.current) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const ctx = gsap.context(() => {
      gsap.from(".req-card", {
        y: reduceMotion ? 0 : 14,
        duration: reduceMotion ? 0 : 0.45,
        stagger: reduceMotion ? 0 : 0.05,
        ease: "power2.out",
        clearProps: "transform",
      });
    }, containerRef);

    return () => ctx.revert();
  }, [loading, tab, page, incoming.length, outgoing.length]);

  if (!user) return null;

  const list = tab === "incoming" ? incoming : outgoing;
  const pageSize = 5;
  const pageCount = Math.ceil(list.length / pageSize);
  const currentPage = Math.min(page, pageCount || 1);
  const pageStart = (currentPage - 1) * pageSize;
  const paginatedList = list.slice(pageStart, pageStart + pageSize);

  return (
    <div ref={containerRef} className="w-full bg-[#FAF8F4]">
      <section className="relative w-full bg-[#FAF8F4] border-b border-[#E2DDD3]">
        <div className="w-full px-6 py-14 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="req-hero-stagger inline-flex items-center gap-2 rounded-full border border-[#D9CFC1] bg-white/50 px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-[#B85D3B]" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A5945]">
                  Lending &amp; borrowing
                </p>
              </div>

              <h1 className="req-hero-stagger mt-6 max-w-3xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-[#1B2A22] sm:text-5xl lg:text-6xl xl:text-7xl">
                Your{" "}
                <span className="font-normal italic text-[#B85D3B]">
                  requests.
                </span>
              </h1>

              <p className="req-hero-stagger mt-6 max-w-2xl text-sm leading-8 text-[#635F56] sm:text-base">
                Approve incoming requests to lock dates and unlock private
                handoff details, or track the items you&apos;re currently
                borrowing.
              </p>

              <div className="req-hero-stagger mt-8 flex flex-wrap items-center gap-4">
                <div className="inline-flex rounded-full bg-[#F2EFE9] border border-[#E2DDD3] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTab("incoming");
                      setPage(1);
                    }}
                    className={`rounded-full px-6 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      tab === "incoming"
                        ? "bg-[#1B2A22] text-[#FAF8F4]"
                        : "text-[#5A564E] hover:text-[#1B2A22]"
                    }`}
                  >
                    Incoming ({incoming.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab("outgoing");
                      setPage(1);
                    }}
                    className={`rounded-full px-6 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      tab === "outgoing"
                        ? "bg-[#1B2A22] text-[#FAF8F4]"
                        : "text-[#5A564E] hover:text-[#1B2A22]"
                    }`}
                  >
                    My borrows ({outgoing.length})
                  </button>
                </div>

                <span className="inline-flex items-center gap-2 text-xs text-[#6B675E]">
                  <FiShield className="h-3.5 w-3.5 text-[#5B7062]" />
                  Contact details unlock on approval
                </span>
              </div>
            </div>

            {/* Unique Handoff-Ticket Collage */}
            <div className="relative hidden lg:col-span-5 lg:block">
              <div className="relative pb-6 pr-5">
                <div className="req-hero-stagger aspect-[4/4.2] overflow-hidden rounded-[2rem] border-[7px] border-white/70 shadow-2xl">
                  <img
                    src={REQUESTS_HERO_PHOTO}
                    alt="Neighbours coordinating an item handoff outdoors"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>

                {/* Top-right vertical stamp card */}
                <div className="req-float group absolute -right-2 -top-5 z-10 w-32 rotate-2 rounded-2xl border border-[#D9CFC1] bg-[#FAF8F4] p-1.5 shadow-xl">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-[#EAE5DC]">
                    <img
                      src={REQUESTS_HERO_STAMP}
                      alt="Prepared workshop tools ready for pickup"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-2 left-2 rounded-full bg-[#1B2A22]/90 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#FAF8F4]">
                      Approved
                    </span>
                  </div>
                </div>

                {/* Bottom-left horizontal handoff ticket */}
                <div className="req-float group absolute -bottom-2 -left-6 z-10 flex items-center gap-3 rounded-2xl border border-[#E2DDD3] bg-white p-2 pr-4 shadow-2xl">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#F2EFE9]">
                    <img
                      src={REQUESTS_HERO_HANDOFF}
                      alt="Neighbours meeting around a table for a handoff"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="leading-tight">
                    <p className="font-serif text-xs font-medium text-[#1B2A22]">
                      Safe handoff
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#5B7062]">
                      <FiLock className="h-2.5 w-2.5" />
                      Locked dates
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full px-6 py-16 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
        {errorMsg && (
          <div className="mx-auto mb-6 max-w-6xl rounded-2xl border border-[#E6B8AE] bg-[#FDF2EF] px-5 py-3.5 text-sm text-[#9A3A28]">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="mx-auto max-w-6xl space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-3xl bg-[#F2EFE9] animate-pulse"
              />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="mx-auto max-w-6xl rounded-3xl border border-dashed border-[#D3CCC0] bg-[#F2EFE9]/50 py-16 px-6 text-center">
            <FiInbox className="h-7 w-7 text-[#8A857B] mx-auto" />
            <p className="mt-4 font-serif text-2xl text-[#1B2A22]">
              {tab === "incoming"
                ? "No incoming requests yet."
                : "You haven't asked to borrow anything yet."}
            </p>
            <p className="mt-2 text-sm text-[#6B675E]">
              {tab === "incoming"
                ? "When a neighbour asks to borrow one of your listings, it will appear here."
                : "Browse the catalog to find a tool, book, or piece of gear near you."}
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl space-y-4">
            {paginatedList.map((req) => {
              const showHandoffDetails = HANDOFF_STATUSES.includes(req.status);
              const hasActions =
                (tab === "incoming" &&
                  ["pending", "returned_by_borrower"].includes(req.status)) ||
                (tab === "outgoing" &&
                  ["pending", "approved", "active", "completed"].includes(
                    req.status,
                  ));
              const otherPerson =
                tab === "incoming" ? req.profiles : req.items?.profiles;

              return (
                <article
                  key={req.id}
                  className="req-card group relative flex flex-col gap-5 overflow-hidden rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-[0_2px_8px_rgba(27,42,34,0.04)] transition-all duration-300 hover:border-[#CFC8BC] hover:shadow-[0_8px_24px_rgba(27,42,34,0.08)] motion-reduce:transform-none sm:p-6 lg:flex-row lg:items-start lg:justify-between lg:gap-8"
                >
                  <div className="min-w-0 flex-1 space-y-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-serif text-2xl font-medium tracking-tight text-[#1B2A22]">
                          {req.items?.title || "Item"}
                        </h3>
                        <span
                          className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                            STATUS_STYLES[req.status] || STATUS_STYLES.pending
                          }`}
                        >
                          {STATUS_LABELS[req.status] || req.status}
                        </span>
                      </div>

                      <p className="mt-2 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#6B675E]">
                        <FiClock className="h-4 w-4 shrink-0 text-[#B85D3B]" />
                        <span>
                          {req.start_date} <span aria-hidden="true">→</span>{" "}
                          {req.end_date}
                        </span>
                        {tab === "incoming" && req.profiles?.full_name ? (
                          <span className="text-[#8A857B]">
                            · requested by {req.profiles.full_name}
                          </span>
                        ) : tab === "outgoing" &&
                          req.items?.profiles?.full_name ? (
                          <span className="text-[#8A857B]">
                            · owner: {req.items.profiles.full_name}
                          </span>
                        ) : null}
                      </p>
                    </div>

                    {req.borrower_message && (
                      <p className="rounded-r-xl border-l-2 border-[#B85D3B]/50 bg-[#FAF8F4] px-4 py-3 text-sm leading-6 text-[#4E4A42]">
                        “{req.borrower_message}”
                      </p>
                    )}

                    {otherPerson?.home_place && (
                      <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E2DDD3] bg-[#F8F6F1] px-3.5 py-2 text-xs text-[#4E4A42]">
                        <span className="font-semibold">Lives in</span>
                        <span>{otherPerson.home_place}</span>
                      </div>
                    )}

                    {showHandoffDetails && (
                      <div className="w-full rounded-2xl border border-[#D5E2D6] bg-[#F3F7F2] p-4 sm:p-5">
                        <div className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D5E2D6] bg-white text-[#426A50]">
                            <FiMapPin className="h-4 w-4" />
                          </span>
                          <div>
                            <h4 className="font-semibold text-[#1B2A22]">
                              Pickup and return plan
                            </h4>
                            <p className="mt-1 text-xs leading-5 text-[#52705A]">
                              Meet the lender at the pickup point. After use,
                              return the item to the lender at the return
                              location below.
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-[#E5EAE2] bg-white p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D786E]">
                              Pickup
                            </p>
                            <p className="mt-1.5 text-sm font-semibold text-[#1B2A22]">
                              {req.pickup_location || "Location not set"}
                            </p>
                            <p className="mt-1 text-xs text-[#6B675E]">
                              {formatHandoffDateTime(req.pickup_at)}
                            </p>
                          </div>
                          <div className="rounded-xl border border-[#E5EAE2] bg-white p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D786E]">
                              Return to
                            </p>
                            <p className="mt-1.5 text-sm font-semibold text-[#1B2A22]">
                              {req.return_location || "Location not set"}
                            </p>
                            <p className="mt-1 text-xs text-[#6B675E]">
                              {formatHandoffDateTime(req.return_at)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#D5E2D6] pt-3 text-xs leading-5 text-[#365642]">
                          <p>
                            <strong>Lender phone:</strong>{" "}
                            {req.owner_contact_phone || "Not provided"}
                          </p>
                          {req.owner_handoff_note && (
                            <p className="whitespace-pre-wrap">
                              <strong>Instructions:</strong>{" "}
                              {req.owner_handoff_note}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {hasActions && (
                    <div className="flex flex-wrap items-center gap-2.5 border-t border-[#F0ECE4] pt-4 lg:w-40 lg:shrink-0 lg:justify-end lg:border-0 lg:pt-1">
                    {tab === "incoming" && req.status === "pending" && (
                      <>
                        <button
                          type="button"
                          disabled={actionId === req.id}
                          onClick={() => openApprovalForm(req)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2A3F33] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D3B] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <FiCheck className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={actionId === req.id}
                          onClick={() => updateStatus(req, "rejected")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6B8AE] bg-[#FDF2EF] px-5 py-2.5 text-xs font-semibold text-[#9A3A28] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F9E3DD] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D3B] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <FiX className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      </>
                    )}

                    {tab === "incoming" &&
                      req.status === "returned_by_borrower" && (
                        <button
                          type="button"
                          disabled={actionId === req.id}
                          onClick={() => updateStatus(req, "completed")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2A3F33] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D3B] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <FiCheck className="h-3.5 w-3.5" />
                          Confirm return
                        </button>
                      )}

                    {tab === "outgoing" && req.status === "pending" && (
                      <button
                        type="button"
                        disabled={actionId === req.id}
                        onClick={() => updateStatus(req, "cancelled")}
                        className="cursor-pointer rounded-full border border-[#DBD5CA] px-5 py-2.5 text-xs font-medium text-[#4E4A42] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#EFEBE3] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D3B] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}

                    {tab === "outgoing" &&
                      (req.status === "approved" ||
                        req.status === "active") && (
                        <button
                          type="button"
                          disabled={actionId === req.id}
                          onClick={() =>
                            updateStatus(req, "returned_by_borrower")
                          }
                          className="cursor-pointer rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2A3F33] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D3B] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Mark returned
                        </button>
                      )}

                    {tab === "outgoing" && req.status === "completed" && (
                      <button
                        type="button"
                        onClick={() => onRequestBorrow?.(req.items)}
                        className="cursor-pointer rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2A3F33] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D3B]"
                      >
                        Request again
                      </button>
                    )}
                    </div>
                  )}
                  </article>
              );
            })}
          </div>
        )}

        {!loading && pageCount > 1 && (
          <nav
            aria-label="Request pagination"
            className="mx-auto mt-6 flex max-w-6xl flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-[#6B675E]">
              Showing {pageStart + 1}–{Math.min(pageStart + pageSize, list.length)} of{" "}
              {list.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
                className="rounded-full border border-[#DBD5CA] px-4 py-2 text-sm font-medium text-[#4E4A42] hover:bg-[#EFEBE3] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-2 text-sm text-[#6B675E]" aria-live="polite">
                Page {currentPage} of {pageCount}
              </span>
              <button
                type="button"
                disabled={currentPage === pageCount}
                onClick={() => setPage(currentPage + 1)}
                className="rounded-full border border-[#DBD5CA] px-4 py-2 text-sm font-medium text-[#4E4A42] hover:bg-[#EFEBE3] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </section>

      <section className="w-full px-6 pb-16 sm:px-10 lg:px-16 lg:pb-24 xl:px-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 rounded-[2rem] bg-[#1B2A22] text-[#FAF8F4] p-8 sm:p-10">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 shrink-0 rounded-full bg-white/10 flex items-center justify-center text-[#E8C4B5]">
              <FiLock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-medium">
                Private until approved
              </h3>
              <p className="mt-1 text-xs leading-6 text-[#C9C4B8]">
                Pickup, return, and lender contact details are shared after
                approval.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="h-10 w-10 shrink-0 rounded-full bg-white/10 flex items-center justify-center text-[#E8C4B5]">
              <FiMessageCircle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-medium">
                Agree on pickup time
              </h3>
              <p className="mt-1 text-xs leading-6 text-[#C9C4B8]">
                Drop a quick message on WhatsApp or phone to confirm the
                landmark and condition.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="h-10 w-10 shrink-0 rounded-full bg-white/10 flex items-center justify-center text-[#E8C4B5]">
              <FiCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-medium">
                Close the loop cleanly
              </h3>
              <p className="mt-1 text-xs leading-6 text-[#C9C4B8]">
                Mark the item returned once dropped off so the owner can confirm
                and complete the borrow.
              </p>
            </div>
          </div>
        </div>
      </section>

      {approvalRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16221B]/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approval-dialog-title"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !approvalSubmitting
            ) {
              setApprovalRequest(null);
            }
          }}
        >
          <form
            onSubmit={approveRequest}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E2DDD3] bg-[#FAF8F4] p-6 shadow-2xl sm:p-8"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B85D3B]">
              Approve borrow request
            </p>
            <h2
              id="approval-dialog-title"
              className="mt-1 font-serif text-2xl font-medium text-[#1B2A22]"
            >
              Handoff details for {approvalRequest.items?.title || "this item"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6B675E]">
              These details will be shown to the borrower. Choose both handoff
              locations and times, including where the item must be returned.
            </p>

            {approvalError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-[#E6B8AE] bg-[#FDF2EF] px-4 py-3 text-sm text-[#9A3A28]"
              >
                {approvalError}
              </p>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#4E4A42]">
                Pickup location
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={handoffForm.pickup_location}
                  onChange={(event) =>
                    setHandoffForm((current) => ({
                      ...current,
                      pickup_location: event.target.value,
                    }))
                  }
                  placeholder="Street address or clear landmark"
                  className="mt-1.5 w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm font-normal outline-none focus:border-[#1B2A22]"
                />
              </label>

              <label className="text-xs font-semibold text-[#4E4A42]">
                Pickup date and time
                <input
                  type="datetime-local"
                  required
                  min={`${approvalRequest.start_date}T00:00`}
                  max={`${approvalRequest.end_date}T23:59`}
                  value={handoffForm.pickup_at}
                  onChange={(event) =>
                    setHandoffForm((current) => ({
                      ...current,
                      pickup_at: event.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm font-normal outline-none focus:border-[#1B2A22]"
                />
              </label>

              <label className="text-xs font-semibold text-[#4E4A42]">
                Return/drop-off location
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={handoffForm.return_location}
                  onChange={(event) =>
                    setHandoffForm((current) => ({
                      ...current,
                      return_location: event.target.value,
                    }))
                  }
                  placeholder="Where the borrower must return the item"
                  className="mt-1.5 w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm font-normal outline-none focus:border-[#1B2A22]"
                />
              </label>

              <label className="text-xs font-semibold text-[#4E4A42]">
                Return date and time
                <input
                  type="datetime-local"
                  required
                  min={handoffForm.pickup_at}
                  max={`${approvalRequest.end_date}T23:59`}
                  value={handoffForm.return_at}
                  onChange={(event) =>
                    setHandoffForm((current) => ({
                      ...current,
                      return_at: event.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm font-normal outline-none focus:border-[#1B2A22]"
                />
              </label>

              <label className="text-xs font-semibold text-[#4E4A42] sm:col-span-2">
                Lender phone number
                <input
                  type="tel"
                  required
                  maxLength={30}
                  value={handoffForm.owner_contact_phone}
                  onChange={(event) =>
                    setHandoffForm((current) => ({
                      ...current,
                      owner_contact_phone: event.target.value,
                    }))
                  }
                  placeholder="Phone number the borrower can use for handoff"
                  className="mt-1.5 w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm font-normal outline-none focus:border-[#1B2A22]"
                />
              </label>

              <label className="text-xs font-semibold text-[#4E4A42] sm:col-span-2">
                Handoff instructions (optional)
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={handoffForm.owner_handoff_note}
                  onChange={(event) =>
                    setHandoffForm((current) => ({
                      ...current,
                      owner_handoff_note: event.target.value,
                    }))
                  }
                  placeholder="Add gate details, what to bring, or return-condition instructions."
                  className="mt-1.5 w-full rounded-xl border border-[#DBD5CA] bg-white px-4 py-2.5 text-sm font-normal outline-none focus:border-[#1B2A22]"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={approvalSubmitting}
                onClick={() => setApprovalRequest(null)}
                className="rounded-xl border border-[#DBD5CA] px-5 py-2.5 text-sm font-medium text-[#4E4A42] hover:bg-[#EFEBE3] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={approvalSubmitting}
                className="rounded-xl bg-[#1B2A22] px-6 py-2.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#2A3F33] disabled:opacity-50"
              >
                {approvalSubmitting ? "Approving..." : "Approve request"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
