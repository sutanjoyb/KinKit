import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toFriendlyError } from "../lib/friendlyError";
import gsap from "gsap";
import {
  FiArrowUpRight,
  FiMapPin,
  FiPlus,
  FiSearch,
  FiShield,
  FiSliders,
  FiTrash2,
} from "react-icons/fi";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

const BROWSE_HERO_PHOTO =
  "https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=1200&q=85";
const BROWSE_HERO_BOOKS =
  "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80";
const BROWSE_HERO_GARDEN =
  "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80";

const CATEGORY_LABELS = {
  all: "All items",
  tools: "Tools",
  ladders_outdoor: "Ladders & outdoor",
  books_media: "Books & media",
  camping_travel: "Camping",
  kitchen_appliances: "Kitchen",
  other: "Other",
};

const CONDITION_BADGES = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
};

const FALLBACK_IMAGES = {
  tools:
    "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80",
  ladders_outdoor:
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80",
  books_media:
    "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80",
  camping_travel:
    "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=800&q=80",
  kitchen_appliances:
    "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80",
  other:
    "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80",
};

function getPhotoUrl(photos, category) {
  const path = photos?.[0]?.storage_path;
  if (path) {
    const { data } = supabase.storage.from("item-photos").getPublicUrl(path);
    if (data?.publicUrl) return data.publicUrl;
  }
  return FALLBACK_IMAGES[category] || FALLBACK_IMAGES.other;
}

export default function ItemCatalog({
  refreshKey,
  initialCategory = "all",
  onOpenAddItem,
  onRequestAuth,
  onRequestBorrow,
  onItemDeleted,
}) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [borrowRequests, setBorrowRequests] = useState({});
  const [localities, setLocalities] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedLocality, setSelectedLocality] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [requestActionId, setRequestActionId] = useState(null);

  const containerRef = useRef(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    supabase
      .from("localities")
      .select("id, name, city")
      .order("name")
      .then(({ data, error }) => {
        if (!error && data) setLocalities(data);
      });
  }, []);

  async function loadItems() {
    setLoading(true);
    setErrorMsg("");

    let query = supabase
      .from("items")
      .select(
        `
        id,
        title,
        description,
        category,
        condition,
        deposit_amount,
        max_borrow_days,
        owner_id,
        locality_id,
        created_at,
        localities ( name, city ),
        profiles!items_owner_id_fkey ( full_name ),
        item_photos ( id, storage_path )
      `,
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (selectedCategory !== "all") {
      query = query.eq("category", selectedCategory);
    }
    if (selectedLocality !== "all") {
      query = query.eq("locality_id", selectedLocality);
    }
    if (searchTerm.trim()) {
      query = query.ilike("title", `%${searchTerm.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.error("ItemCatalog query error:", error);
      setErrorMsg(
        toFriendlyError(error, "Could not load the catalog right now."),
      );
      setItems([]);
    } else {
      setItems(data || []);

      if (user) {
        const { data: requests, error: requestsError } = await supabase
          .from("borrow_requests")
          .select("id, item_id, status, start_date, end_date, borrower_message")
          .eq("borrower_id", user.id)
          .order("created_at", { ascending: false });

        if (requestsError) {
          setErrorMsg(requestsError.message);
          setBorrowRequests(null);
        } else {
          const requestsByItem = {};
          for (const request of requests || []) {
            if (!requestsByItem[request.item_id]) {
              requestsByItem[request.item_id] = request;
            }
          }
          setBorrowRequests(requestsByItem);
        }
      } else {
        setBorrowRequests({});
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadItems();
  }, [selectedCategory, selectedLocality, searchTerm, refreshKey, user?.id]);

  async function handleCancelRequest(request) {
    if (!user || request.status !== "pending") return;
    setRequestActionId(request.item_id);
    setErrorMsg("");

    try {
      const { data, error } = await supabase
        .from("borrow_requests")
        .update({ status: "cancelled" })
        .eq("id", request.id)
        .eq("borrower_id", user.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error("This request is no longer pending. Please refresh.");
      }

      setBorrowRequests((current) => ({
        ...current,
        [request.item_id]: { ...request, status: "cancelled" },
      }));
    } catch (err) {
      setErrorMsg(err.message || "Could not cancel this request.");
    } finally {
      setRequestActionId(null);
    }
  }

  async function handleDeleteItem(item) {
    if (!user || user.id !== item.owner_id) return;
    setDeletingId(item.id);
    setErrorMsg("");

    try {
      const paths = (item.item_photos || [])
        .map((p) => p.storage_path)
        .filter(Boolean);

      if (paths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("item-photos")
          .remove(paths);
        if (storageError) {
          console.warn("Storage cleanup warning:", storageError.message);
        }
      }

      const { error: deleteError } = await supabase
        .from("items")
        .delete()
        .eq("id", item.id)
        .eq("owner_id", user.id);

      if (deleteError) throw deleteError;

      setItems((prev) => prev.filter((row) => row.id !== item.id));
      setConfirmDeleteId(null);
      onItemDeleted?.(item.id);
    } catch (err) {
      setErrorMsg(err.message || "Could not remove this listing.");
    } finally {
      setDeletingId(null);
    }
  }

  const sortedItems = useMemo(() => {
    const copy = [...items];
    if (sortBy === "deposit_low") {
      copy.sort(
        (a, b) =>
          (Number(a.deposit_amount) || 0) - (Number(b.deposit_amount) || 0),
      );
    } else if (sortBy === "free_first") {
      copy.sort((a, b) => {
        const aFree = Number(a.deposit_amount) === 0 ? 0 : 1;
        const bFree = Number(b.deposit_amount) === 0 ? 0 : 1;
        return aFree - bFree;
      });
    }
    return copy;
  }, [items, sortBy]);

  useLayoutEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".browse-hero-stagger", {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.to(".browse-drift", {
        y: -7,
        duration: 3.1,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.45,
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  useLayoutEffect(() => {
    if (loading || !sortedItems.length || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".catalog-card", {
        y: 24,
        opacity: 0,
        duration: 0.6,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    }, containerRef);

    return () => ctx.revert();
  }, [loading, sortedItems.length, selectedCategory, sortBy]);

  return (
    <div ref={containerRef} className="w-full bg-[#FAF8F4]">
      <section className="relative w-full bg-[#FAF8F4] border-b border-[#E2DDD3]">
        <div className="w-full px-6 py-14 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="browse-hero-stagger inline-flex items-center gap-2 rounded-full border border-[#D9CFC1] bg-white/50 px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-[#B85D3B]" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A5945]">
                  Neighbourhood catalog
                </p>
              </div>

              <h1 className="browse-hero-stagger mt-6 max-w-3xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-[#1B2A22] sm:text-5xl lg:text-6xl xl:text-7xl">
                Available on your{" "}
                <span className="font-normal italic text-[#B85D3B]">
                  street.
                </span>
              </h1>

              <p className="browse-hero-stagger mt-6 max-w-2xl text-sm leading-8 text-[#635F56] sm:text-base">
                Search everyday tools, ladders, camping gear, books, and kitchen
                extras shared by verified neighbours. Filter by locality or sort
                for free-to-borrow items.
              </p>

              <div className="browse-hero-stagger mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => (user ? onOpenAddItem?.() : onRequestAuth?.())}
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[#1B2A22] px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] transition-colors duration-300 cursor-pointer"
                >
                  <FiPlus className="h-4 w-4" />
                  <span>List an item</span>
                  <FiArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                </button>
                <span className="inline-flex items-center gap-2 text-xs text-[#6B675E]">
                  <FiShield className="h-4 w-4 text-[#5B7062]" />
                  Contact details stay private until approved
                </span>
              </div>
            </div>

            <div className="relative hidden lg:col-span-5 lg:block">
              <div className="relative pb-6 pl-8">
                <div className="aspect-[4/4.2] overflow-hidden rounded-[2rem] border-[7px] border-white/70 shadow-2xl">
                  <img
                    src={BROWSE_HERO_PHOTO}
                    alt="Organized tools ready to share"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>

                <div className="browse-drift group absolute -left-4 top-8 z-10 flex w-44 xl:w-48 items-center gap-3 rounded-2xl border border-[#E2DDD3] bg-[#FAF8F4]/95 p-2 shadow-xl backdrop-blur-xs">
                  <div className="aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-xl bg-[#EAE5DC]">
                    <img
                      src={BROWSE_HERO_BOOKS}
                      alt="Books and field guides on a shelf"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 pr-1">
                    <p className="font-serif text-xs font-medium text-[#1B2A22] truncate">
                      Books &amp; notes
                    </p>
                    <p className="text-[10px] text-[#7D786E] truncate">
                      Guides &amp; novels
                    </p>
                  </div>
                </div>

                <div className="browse-drift group absolute -bottom-3 -right-3 z-10 flex items-center gap-2.5 rounded-full border border-[#E2DDD3] bg-[#1B2A22] p-1.5 pr-4 text-[#FAF8F4] shadow-2xl">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#FAF8F4]/80">
                    <img
                      src={BROWSE_HERO_GARDEN}
                      alt="Garden tools and outdoor greenery"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="leading-tight">
                    <p className="font-serif text-xs font-medium">Garden</p>
                    <p className="text-[10px] text-[#E8C4B5]">
                      Ladders &amp; care
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full px-6 py-16 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="relative flex-1">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D786E]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search drills, tents, baking tins, books..."
              className="w-full rounded-full border border-[#DBD5CA] bg-white pl-11 pr-5 py-3.5 text-sm outline-none focus:border-[#1B2A22] focus:ring-4 focus:ring-[#1B2A22]/10"
            />
          </div>

          <select
            value={selectedLocality}
            onChange={(e) => setSelectedLocality(e.target.value)}
            className="rounded-full border border-[#DBD5CA] bg-white px-5 py-3.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22]"
          >
            <option value="all">All localities</option>
            {localities.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}, {loc.city}
              </option>
            ))}
          </select>

          <div className="relative">
            <FiSliders className="absolute left-4 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7D786E] pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full lg:w-auto rounded-full border border-[#DBD5CA] bg-white pl-10 pr-5 py-3.5 text-sm text-[#1B2A22] outline-none focus:border-[#1B2A22]"
            >
              <option value="newest">Newest first</option>
              <option value="free_first">Free to borrow first</option>
              <option value="deposit_low">Deposit: low to high</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-2">
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedCategory(key)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer ${
                selectedCategory === key
                  ? "bg-[#1B2A22] text-[#FAF8F4]"
                  : "bg-[#F2EFE9] text-[#4E4A42] hover:bg-[#E5E0D6]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-[#E6B8AE] bg-[#FDF2EF] px-5 py-4 text-sm text-[#9A3A28]"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-3xl bg-[#F2EFE9] animate-pulse"
                />
              ))}
            </div>
          ) : sortedItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D3CCC0] bg-[#F2EFE9]/50 py-16 px-6 text-center">
              <p className="font-serif text-2xl text-[#1B2A22]">
                Nothing listed here yet.
              </p>
              <p className="mt-2 text-sm text-[#6B675E]">
                Have something gathering dust? Put it up for a neighbour to use.
              </p>
              <button
                type="button"
                onClick={() => (user ? onOpenAddItem?.() : onRequestAuth?.())}
                className="mt-6 rounded-full bg-[#1B2A22] px-6 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] transition cursor-pointer"
              >
                List the first item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {sortedItems.map((item) => {
                const photoUrl = getPhotoUrl(item.item_photos, item.category);
                const isOwner = user?.id === item.owner_id;
                const isConfirming = confirmDeleteId === item.id;
                const isDeleting = deletingId === item.id;
                const borrowRequest = borrowRequests?.[item.id];
                const isRequestActionPending = requestActionId === item.id;

                return (
                  <article
                    key={item.id}
                    className="catalog-card group rounded-3xl border border-[#E2DDD3] bg-white overflow-hidden hover:shadow-xl hover:shadow-[#1B2A22]/5 hover:-translate-y-1 transition-all duration-300 flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-[#F2EFE9] relative overflow-hidden">
                      <img
                        src={photoUrl}
                        alt={item.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <span className="absolute top-3.5 left-3.5 rounded-full bg-[#FAF8F4]/95 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-[#1B2A22]">
                        {CONDITION_BADGES[item.condition] || item.condition}
                      </span>
                      <span className="absolute top-3.5 right-3.5 rounded-full bg-[#1B2A22]/90 px-3 py-1 text-[11px] font-semibold text-[#FAF8F4]">
                        {Number(item.deposit_amount) > 0
                          ? `₹${item.deposit_amount} dep.`
                          : "Free"}
                      </span>
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="font-serif text-xl font-medium text-[#1B2A22] line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#6B675E] line-clamp-2">
                        {item.description}
                      </p>

                      <div className="mt-auto pt-5 flex items-center justify-between gap-2 text-xs text-[#7D786E] border-t border-[#F0ECE4]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <FiMapPin className="h-3.5 w-3.5 shrink-0 text-[#B85D3B]" />
                          <span className="truncate">
                            {item.localities?.name || "Local"}
                          </span>
                        </span>
                        <span className="shrink-0 font-medium text-[#4E4A42]">
                          {isOwner
                            ? "Your listing"
                            : item.profiles?.full_name || "Neighbour"}
                        </span>
                      </div>

                      {isOwner ? (
                        <div className="mt-4">
                          {isConfirming ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDeleteItem(item)}
                                className="flex-1 rounded-full bg-[#9A3A28] hover:bg-[#7F2E1F] text-white py-2 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                              >
                                {isDeleting ? "Removing..." : "Confirm delete"}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-full border border-[#DBD5CA] px-3.5 py-2 text-xs font-medium text-[#4E4A42] hover:bg-[#F2EFE9] transition cursor-pointer"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E6B8AE] bg-[#FDF2EF] hover:bg-[#9A3A28] hover:text-white hover:border-[#9A3A28] text-[#9A3A28] py-2 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <FiTrash2 className="h-3.5 w-3.5" />
                              Remove listing
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="mt-4 flex gap-2">
                          {borrowRequests === null ? (
                            <span
                              role="status"
                              className="w-full rounded-full bg-[#F2EFE9] px-3 py-2.5 text-center text-xs text-[#6B675E]"
                            >
                              Request status unavailable
                            </span>
                          ) : borrowRequest?.status === "pending" ? (
                            <>
                              <button
                                type="button"
                                disabled={isRequestActionPending}
                                onClick={() =>
                                  handleCancelRequest(borrowRequest)
                                }
                                className="flex-1 rounded-full border border-[#E6B8AE] bg-[#FDF2EF] px-3 py-2.5 text-xs font-semibold text-[#9A3A28] hover:bg-[#F9E3DD] disabled:opacity-50 transition cursor-pointer"
                              >
                                {isRequestActionPending
                                  ? "Cancelling..."
                                  : "Cancel request"}
                              </button>
                              <button
                                type="button"
                                disabled={isRequestActionPending}
                                onClick={() =>
                                  onRequestBorrow?.(item, borrowRequest)
                                }
                                className="flex-1 rounded-full bg-[#1B2A22] px-3 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                Request again
                              </button>
                            </>
                          ) : borrowRequest?.status === "approved" ? (
                            <button
                              type="button"
                              onClick={() =>
                                user
                                  ? onRequestBorrow?.(item)
                                  : onRequestAuth?.()
                              }
                              className="w-full rounded-full bg-[#1B2A22] hover:bg-[#B85D3B] text-[#FAF8F4] py-2.5 text-xs font-semibold tracking-wide transition-colors duration-300 cursor-pointer"
                            >
                              {user ? "Request to borrow" : "Sign in to borrow"}
                            </button>
                          ) : borrowRequest &&
                            ["active", "returned_by_borrower"].includes(
                              borrowRequest.status,
                            ) ? (
                            <span className="w-full rounded-full bg-[#ECF4EE] px-3 py-2.5 text-center text-xs font-semibold text-[#244C34]">
                              Request{" "}
                              {borrowRequest.status.replaceAll("_", " ")}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                user
                                  ? onRequestBorrow?.(item)
                                  : onRequestAuth?.()
                              }
                              className="w-full rounded-full bg-[#1B2A22] hover:bg-[#B85D3B] text-[#FAF8F4] py-2.5 text-xs font-semibold tracking-wide transition-colors duration-300 cursor-pointer"
                            >
                              {user ? "Request to borrow" : "Sign in to borrow"}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="w-full px-6 pb-16 sm:px-10 lg:px-16 lg:pb-24 xl:px-20">
        <div className="rounded-[2rem] bg-[#1B2A22] p-8 text-[#FAF8F4] sm:p-12 lg:p-14 flex flex-col md:flex-row md:items-center justify-between gap-7">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E8C4B5]">
              Don&apos;t see what you need?
            </p>
            <h2 className="mt-3 font-serif text-2xl font-medium sm:text-3xl">
              Put something from your own shelf into the catalog.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => (user ? onOpenAddItem?.() : onRequestAuth?.())}
            className="self-start md:self-auto shrink-0 rounded-full bg-[#FAF8F4] px-7 py-3.5 text-sm font-semibold text-[#1B2A22] hover:bg-[#E8C4B5] transition cursor-pointer"
          >
            {user ? "List an item" : "Join KinKit"}
          </button>
        </div>
      </section>
    </div>
  );
}
