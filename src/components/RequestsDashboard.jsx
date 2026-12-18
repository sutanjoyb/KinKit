import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiInbox,
  FiLayers,
  FiLock,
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

const CONTACT_LABELS = {
  whatsapp: "WhatsApp",
  phone: "Phone",
  email: "Email",
  in_person: "Meet at landmark",
};

export default function RequestsDashboard({ refreshKey }) {
  const { user } = useAuth();
  const [tab, setTab] = useState("incoming");
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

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
          created_at,
          items (
            id,
            title,
            owner_id,
            profiles!items_owner_id_fkey ( full_name, home_place, phone_number, contact_preference, contact_details )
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
            created_at,
            items ( id, title, owner_id ),
            profiles!borrow_requests_borrower_id_fkey ( full_name, home_place, phone_number, contact_preference, contact_details )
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
      if (nextStatus === "approved") {
        const { error: lockErr } = await supabase
          .from("item_unavailability")
          .insert({
            item_id: req.item_id,
            start_date: req.start_date,
            end_date: req.end_date,
            reason: "booked",
          });

        if (lockErr) {
          throw new Error(
            "Those dates overlap with another booking or blackout.",
          );
        }
      }

      const payload = { status: nextStatus };
      if (nextStatus === "returned_by_borrower") {
        payload.returned_by_borrower_at = new Date().toISOString();
      }
      if (nextStatus === "completed") {
        payload.completed_at = new Date().toISOString();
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
    const ctx = gsap.context(() => {
      gsap.from(".req-card", {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform",
      });
    }, containerRef);

    return () => ctx.revert();
  }, [loading, tab, incoming.length, outgoing.length]);

  if (!user) return null;

  const list = tab === "incoming" ? incoming : outgoing;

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
                    onClick={() => setTab("incoming")}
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
                    onClick={() => setTab("outgoing")}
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
          <div className="mb-6 rounded-2xl border border-[#E6B8AE] bg-[#FDF2EF] px-5 py-3.5 text-sm text-[#9A3A28]">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-3xl bg-[#F2EFE9] animate-pulse"
              />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D3CCC0] bg-[#F2EFE9]/50 py-16 px-6 text-center">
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
          <div className="space-y-4">
            {list.map((req) => {
              const showContact = [
                "approved",
                "active",
                "returned_by_borrower",
                "completed",
              ].includes(req.status);
              const otherPerson =
                tab === "incoming" ? req.profiles : req.items?.profiles;

              return (
                <div
                  key={req.id}
                  className="req-card flex flex-col lg:flex-row lg:items-center justify-between gap-5 rounded-3xl border border-[#E2DDD3] bg-white p-6 sm:p-7 hover:shadow-md transition"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-serif text-xl font-medium text-[#1B2A22]">
                        {req.items?.title || "Item"}
                      </h3>
                      <span
                        className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                          STATUS_STYLES[req.status] || STATUS_STYLES.pending
                        }`}
                      >
                        {STATUS_LABELS[req.status] || req.status}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#6B675E] inline-flex flex-wrap items-center gap-2">
                      <FiClock className="h-3.5 w-3.5 text-[#B85D3B]" />
                      <span>
                        {req.start_date} → {req.end_date}
                      </span>
                      {tab === "incoming" && req.profiles?.full_name ? (
                        <span>· requested by {req.profiles.full_name}</span>
                      ) : tab === "outgoing" &&
                        req.items?.profiles?.full_name ? (
                        <span>· owner: {req.items.profiles.full_name}</span>
                      ) : null}
                    </p>

                    {req.borrower_message && (
                      <p className="text-sm text-[#4E4A42] italic">
                        “{req.borrower_message}”
                      </p>
                    )}

                    {otherPerson?.home_place && (
                      <div className="pt-1">
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-[#F2EFE9] border border-[#E2DDD3] px-3.5 py-2 text-xs text-[#1B2A22]">
                          <span className="font-semibold">Lives in:</span>
                          <span>{otherPerson.home_place}</span>
                        </div>
                      </div>
                    )}

                    {showContact && otherPerson?.phone_number && (
                      <div className="pt-1">
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-[#ECF4EE] border border-[#C4DACB] px-3.5 py-2 text-xs text-[#1B2A22]">
                          <span className="font-semibold">Phone:</span>
                          <span>{otherPerson.phone_number}</span>
                        </div>
                      </div>
                    )}

                    {showContact && otherPerson?.contact_details && (
                      <div className="pt-1">
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-[#ECF4EE] border border-[#C4DACB] px-3.5 py-2 text-xs text-[#1B2A22]">
                          <span className="font-semibold">
                            {CONTACT_LABELS[otherPerson.contact_preference] ||
                              "Contact"}
                            :
                          </span>
                          <span>{otherPerson.contact_details}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {tab === "incoming" && req.status === "pending" && (
                      <>
                        <button
                          type="button"
                          disabled={actionId === req.id}
                          onClick={() => updateStatus(req, "approved")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2A3F33] disabled:opacity-50 transition cursor-pointer"
                        >
                          <FiCheck className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={actionId === req.id}
                          onClick={() => updateStatus(req, "rejected")}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6B8AE] bg-[#FDF2EF] px-5 py-2.5 text-xs font-semibold text-[#9A3A28] hover:bg-[#F9E3DD] disabled:opacity-50 transition cursor-pointer"
                        >
                          <FiX className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      </>
                    )}

                    {tab === "incoming" &&
                      (req.status === "approved" ||
                        req.status === "active" ||
                        req.status === "returned_by_borrower") && (
                        <button
                          type="button"
                          disabled={actionId === req.id}
                          onClick={() => updateStatus(req, "completed")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2A3F33] disabled:opacity-50 transition cursor-pointer"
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
                        className="rounded-full border border-[#DBD5CA] px-5 py-2.5 text-xs font-medium text-[#4E4A42] hover:bg-[#EFEBE3] disabled:opacity-50 transition cursor-pointer"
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
                          className="rounded-full bg-[#1B2A22] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2A3F33] disabled:opacity-50 transition cursor-pointer"
                        >
                          Mark returned
                        </button>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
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
                Contact details only appear after the owner approves the dates.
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
    </div>
  );
}
