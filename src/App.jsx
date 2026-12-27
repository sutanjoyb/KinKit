import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiLock,
  FiLogIn,
  FiMenu,
  FiMapPin,
  FiShield,
  FiX,
} from "react-icons/fi";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider, useToast } from "./context/ToastContext";
import KinKitLogo from "./components/KinKitLogo";
import AuthForm from "./components/AuthForm";
import AddItemModal from "./components/AddItemModal";
import ItemCatalog from "./components/ItemCatalog";
import BorrowRequestModal from "./components/BorrowRequestModal";
import RequestsDashboard from "./components/RequestsDashboard";
import AccountPage from "./components/AccountPage";
import AboutPage from "./components/AboutPage";
import { isValidPhoneNumber } from "./lib/phoneNumber";

gsap.registerPlugin(ScrollTrigger);

const HERO_PHOTO_MAIN =
  "https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=1200&q=85";
const TRUST_PHOTO =
  "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=85";

const FEATURED_CATEGORIES = [
  {
    key: "tools",
    title: "Tools & DIY",
    subtitle: "Drills, saws & fix-it kits",
    image:
      "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80",
  },
  {
    key: "camping_travel",
    title: "Camping & outdoor",
    subtitle: "Tents, packs & camp stoves",
    image:
      "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80",
  },
  {
    key: "books_media",
    title: "Books & reads",
    subtitle: "Novels, guides & magazines",
    image:
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=80",
  },
  {
    key: "kitchen_appliances",
    title: "Kitchen extras",
    subtitle: "Stand mixers & baking gear",
    image:
      "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80",
  },
  {
    key: "ladders_outdoor",
    title: "Ladders & garden",
    subtitle: "Step ladders, shears & hoses",
    image:
      "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80",
  },
];

const TRUST_POINTS = [
  {
    Icon: FiLock,
    title: "Private until approved",
    text: "Your phone number and pickup landmark stay hidden until you approve a borrow request.",
  },
  {
    Icon: FiCalendar,
    title: "No double-bookings",
    text: "Approved dates lock automatically so two neighbours never clash.",
  },
  {
    Icon: FiCheckCircle,
    title: "Clear return handoff",
    text: "Both sides track pickup, return, and completion in one calm place.",
  },
];

const COMMUNITY_STORIES = [
  {
    quote:
      "Borrowed a Bosch drill for two hours to hang shelves instead of buying one I'd use once a year. Returned it over evening tea.",
    author: "Rohan D.",
    locality: "Beltola Residency",
    item: "Cordless Drill",
  },
  {
    quote:
      "Our camping tent sat in the loft for eight months. Now it actually gets used on weekends by people down the street.",
    author: "Meghna S.",
    locality: "Six Mile Heights",
    item: "2-Person Tent",
  },
  {
    quote:
      "Nobody sees my phone number until I approve the request. It feels thoughtful and genuinely safe.",
    author: "Anirban K.",
    locality: "Zoo Road Gardens",
    item: "Design Books",
  },
  {
    quote:
      "Baked a birthday cake with a stand mixer from two lanes over and met a great neighbour in the process.",
    author: "Nandini P.",
    locality: "Greenwood Enclave",
    item: "Stand Mixer",
  },
  {
    quote:
      "Clear pickup and return landmarks made handoffs fast even when juggling evening errands.",
    author: "Rituparna H.",
    locality: "Beltola Residency",
    item: "Aluminum Ladder",
  },
];

function MarqueeTrack({ children, tweenRef, className = "" }) {
  return (
    <div
      className="relative w-full overflow-hidden"
      onMouseEnter={() => tweenRef.current?.pause()}
      onMouseLeave={() => tweenRef.current?.play()}
    >
      <div className={`flex w-max ${className}`}>
        <div className="flex shrink-0 gap-6 pr-6">{children}</div>
        <div className="flex shrink-0 gap-6 pr-6" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const { user, profile, loading, signOut } = useAuth();
  const { showToast } = useToast();

  const [view, setView] = useState("home");
  const [browseCategory, setBrowseCategory] = useState("all");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [catalogRefreshKey, setCatalogRefreshKey] = useState(0);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedBorrowRequest, setSelectedBorrowRequest] = useState(null);
  const [requestsRefreshKey, setRequestsRefreshKey] = useState(0);

  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [isReviewsPaused, setIsReviewsPaused] = useState(false);

  const homeRef = useRef(null);
  const shelfTweenRef = useRef(null);
  const prevUserRef = useRef(user);
  const viewContainerRef = useRef(null);
  const navSweepRef = useRef(null);
  const hasMountedViewRef = useRef(false);

  const isWorkspaceView = view === "requests" || view === "account";

  useEffect(() => {
    if (!isMobileNavOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobileNavOpen]);

  useEffect(() => {
    const wasSignedIn = Boolean(prevUserRef.current);
    prevUserRef.current = user;

    if (!loading && wasSignedIn && !user) {
      setSelectedItem(null);
      setSelectedBorrowRequest(null);
      setShowAddItemModal(false);
      setView("home");
      setShowLogoutModal(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [user, loading]);

  async function handleSignOut() {
    setIsMobileNavOpen(false);
    await signOut();
    setSelectedItem(null);
    setSelectedBorrowRequest(null);
    setShowAddItemModal(false);
    setView("home");
    setShowLogoutModal(true);
    showToast("You have been signed out.", "info");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function slideStory(direction = 1) {
    setSlideDirection(direction);
    setActiveStoryIndex(
      (prev) =>
        (prev + direction + COMMUNITY_STORIES.length) %
        COMMUNITY_STORIES.length,
    );
  }

  function selectStory(nextIndex) {
    if (nextIndex === activeStoryIndex) return;
    setSlideDirection(nextIndex > activeStoryIndex ? 1 : -1);
    setActiveStoryIndex(nextIndex);
  }

  useEffect(() => {
    if (loading || view !== "home") return;

    const timer = setInterval(() => {
      setSlideDirection(1);
      setActiveStoryIndex((prev) => (prev + 1) % COMMUNITY_STORIES.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [loading, view, activeStoryIndex]);

  useLayoutEffect(() => {
    if (loading || view !== "home" || !homeRef.current) return;
    const ctx = gsap.context(() => {
      shelfTweenRef.current = gsap.to(".shelf-marquee", {
        xPercent: -50,
        duration: 34,
        repeat: -1,
        ease: "none",
      });
    }, homeRef);
    return () => {
      shelfTweenRef.current = null;
      ctx.revert();
    };
  }, [loading, view]);

  useLayoutEffect(() => {
    if (loading || !viewContainerRef.current) return;
    if (!hasMountedViewRef.current) {
      hasMountedViewRef.current = true;
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        viewContainerRef.current,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          ease: "power3.out",
          clearProps: "transform,opacity",
        },
      );
      if (navSweepRef.current) {
        gsap.fromTo(
          navSweepRef.current,
          { scaleX: 0, opacity: 1 },
          {
            scaleX: 1,
            opacity: 0,
            duration: 0.5,
            ease: "power2.out",
            transformOrigin: "left center",
          },
        );
      }
    });
    return () => ctx.revert();
  }, [view, loading]);

  function goTo(nextView, category = "all") {
    if (nextView === "browse") setBrowseCategory(category);
    setView(nextView);
    setIsMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenAddItem() {
    if (!user) {
      showToast("Sign in to list an item.", "info");
      setShowAuthModal(true);
      return;
    }
    if (!isValidPhoneNumber(profile?.phone_number)) {
      showToast("Add a valid phone number in Account before listing.", "error");
      goTo("account");
      return;
    }
    setShowAddItemModal(true);
  }

  function handleRequestBorrow(item, existingRequest = null) {
    if (!user) {
      showToast("Sign in to request an item.", "info");
      setShowAuthModal(true);
      return;
    }
    if (!isValidPhoneNumber(profile?.phone_number)) {
      showToast(
        "Add a valid phone number in Account before borrowing.",
        "error",
      );
      goTo("account");
      return;
    }
    setSelectedItem(item);
    setSelectedBorrowRequest(existingRequest);
  }

  useEffect(() => {
    if (
      !showAuthModal &&
      !showAddItemModal &&
      !selectedItem &&
      !showLogoutModal
    )
      return;
    function onKeyDown(e) {
      if (e.key === "Escape") {
        setShowAuthModal(false);
        setShowAddItemModal(false);
        setSelectedItem(null);
        setShowLogoutModal(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAuthModal, showAddItemModal, selectedItem, showLogoutModal]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F4]">
        <div className="h-8 w-8 border-2 border-[#E2DDD3] border-t-[#1B2A22] rounded-full animate-spin" />
      </div>
    );
  }

  const websiteNav = [
    { id: "home", label: "Home" },
    { id: "browse", label: "Browse" },
    { id: "about", label: "About" },
    { id: "guidelines", label: "Guidelines" },
    { id: "contact", label: "Contact" },
  ];

  const avatarInitials = (profile?.full_name || user?.email || "N")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const activeStory = COMMUNITY_STORIES[activeStoryIndex];
  const prevStory =
    COMMUNITY_STORIES[
      (activeStoryIndex - 1 + COMMUNITY_STORIES.length) %
        COMMUNITY_STORIES.length
    ];
  const nextStory =
    COMMUNITY_STORIES[(activeStoryIndex + 1) % COMMUNITY_STORIES.length];

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FAF8F4] text-[#1B2A22] overflow-x-hidden">
      <header className="sticky top-0 z-40 w-full bg-[#1B2A22] text-[#FAF8F4] border-b border-white/10">
        <div className="mx-auto flex h-[68px] sm:h-[76px] w-full items-center justify-between px-4 sm:px-8 lg:px-16 xl:px-20">
          <button
            type="button"
            onClick={() => goTo("home")}
            className="flex shrink-0 items-center gap-2.5 cursor-pointer"
          >
            <KinKitLogo variant="light" className="h-8 w-8 sm:h-9 sm:w-9" />
            <span className="font-serif text-[22px] font-medium tracking-tight text-[#FAF8F4]">
              KinKit
            </span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {websiteNav.map((item) => {
              const isActive = view === item.id;
              return (
                <Fragment key={item.id}>
                  <button
                    type="button"
                    onClick={() => goTo(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#FAF8F4]"
                        : "text-[#B8C0B6] hover:text-[#FAF8F4]"
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute left-1/2 -bottom-0.5 h-1 w-1 -translate-x-1/2 rounded-full bg-[#E8C4B5]" />
                    )}
                  </button>

                  {item.id === "browse" && user && (
                    <button
                      type="button"
                      onClick={() => goTo("requests")}
                      aria-current={view === "requests" ? "page" : undefined}
                      className={`relative px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        view === "requests"
                          ? "text-[#FAF8F4]"
                          : "text-[#B8C0B6] hover:text-[#FAF8F4]"
                      }`}
                    >
                      Requests
                      {view === "requests" && (
                        <span className="absolute left-1/2 -bottom-0.5 h-1 w-1 -translate-x-1/2 rounded-full bg-[#E8C4B5]" />
                      )}
                    </button>
                  )}
                </Fragment>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => goTo("account")}
                aria-label="Open member account"
                className={`h-9 w-9 rounded-full text-xs font-semibold flex items-center justify-center transition cursor-pointer ${
                  view === "account"
                    ? "bg-[#B85D3B] text-[#FAF8F4] ring-2 ring-[#E8C4B5]/60 ring-offset-2 ring-offset-[#1B2A22]"
                    : "bg-[#FAF8F4] text-[#1B2A22] hover:bg-[#E8C4B5]"
                }`}
              >
                {avatarInitials}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="hidden sm:inline-block text-sm font-medium text-[#D4CFC4] hover:text-[#FAF8F4] cursor-pointer"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="rounded-full bg-[#FAF8F4] px-5 py-2 text-xs font-semibold text-[#1B2A22] hover:bg-[#E8C4B5] transition cursor-pointer"
                >
                  Join KinKit
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsMobileNavOpen((o) => !o)}
              className="lg:hidden h-9 w-9 rounded-full border border-white/20 text-[#FAF8F4] flex items-center justify-center cursor-pointer"
              aria-label={isMobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileNavOpen}
            >
              {isMobileNavOpen ? (
                <FiX className="h-4.5 w-4.5" />
              ) : (
                <FiMenu className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      <div
        ref={navSweepRef}
        aria-hidden="true"
        className="sticky top-[68px] sm:top-[76px] z-30 h-[2px] w-full bg-[#B85D3B] origin-left opacity-0 pointer-events-none"
      />

      {isMobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button
            type="button"
            onClick={() => setIsMobileNavOpen(false)}
            className="absolute inset-0 h-full w-full bg-[#16221B]/45 backdrop-blur-sm"
            aria-label="Close menu"
          />
          <nav
            aria-label="Mobile navigation"
            role="dialog"
            aria-modal="true"
            className="mobile-nav-drawer absolute right-0 top-0 flex h-full w-[min(85vw,340px)] flex-col bg-[#FAF8F4] border-l border-[#E2DDD3] px-5 pb-6 pt-5 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E2DDD3] pb-4">
              <span className="font-serif text-xl font-medium text-[#1B2A22]">
                Menu
              </span>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(false)}
                className="h-9 w-9 rounded-full bg-[#F2EFE9] text-[#1B2A22] flex items-center justify-center cursor-pointer"
                aria-label="Close menu"
              >
                <FiX className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              {websiteNav.map((item) => (
                <Fragment key={item.id}>
                  <button
                    type="button"
                    onClick={() => goTo(item.id)}
                    className={`w-full rounded-xl px-4 py-3 text-left text-sm font-medium cursor-pointer ${
                      view === item.id
                        ? "bg-[#1B2A22] text-[#FAF8F4]"
                        : "text-[#5A564E] hover:bg-[#F2EFE9]"
                    }`}
                  >
                    {item.label}
                  </button>
                  {item.id === "browse" && user && (
                    <button
                      type="button"
                      onClick={() => goTo("requests")}
                      className={`w-full rounded-xl px-4 py-3 text-left text-sm font-medium cursor-pointer ${
                        view === "requests"
                          ? "bg-[#1B2A22] text-[#FAF8F4]"
                          : "text-[#5A564E] hover:bg-[#F2EFE9]"
                      }`}
                    >
                      Requests
                    </button>
                  )}
                </Fragment>
              ))}
            </div>

            <div className="mt-auto pt-6 border-t border-[#E2DDD3]">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#E6B8AE] bg-[#FDF2EF] py-3 text-xs font-semibold text-[#9A3A28] hover:bg-[#9A3A28] hover:text-white transition cursor-pointer"
                >
                  <FiLogOut className="h-4 w-4" />
                  Sign out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileNavOpen(false);
                    setShowAuthModal(true);
                  }}
                  className="w-full rounded-full bg-[#1B2A22] py-3 text-xs font-semibold text-[#FAF8F4] cursor-pointer"
                >
                  Sign in or join
                </button>
              )}
            </div>
          </nav>
        </div>
      )}

      <main ref={viewContainerRef} className="flex-1 w-full">
        {view === "home" && (
          <div ref={homeRef} className="w-full">
            <section className="w-full bg-[#FAF8F4] px-6 py-14 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#D9CFC1] bg-white/60 px-4 py-2">
                    <span className="h-2 w-2 rounded-full bg-[#B85D3B]" />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A5945]">
                      Neighbourhood sharing site
                    </p>
                  </div>

                  <h1 className="mt-6 max-w-3xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-[#1B2A22] sm:text-5xl lg:text-6xl xl:text-7xl">
                    Borrow the ladder. Return it with a{" "}
                    <span className="font-normal italic text-[#B85D3B]">
                      story.
                    </span>
                  </h1>

                  <p className="mt-6 max-w-2xl text-sm leading-8 text-[#635F56] sm:text-base">
                    Share everyday tools, books, kitchen extras, and outdoor
                    gear with neighbours down the road—with clear pickup and
                    return landmarks.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => goTo("browse", "all")}
                      className="inline-flex items-center gap-2.5 rounded-full bg-[#1B2A22] px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] transition cursor-pointer"
                    >
                      <span>Browse the catalog</span>
                      <FiArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenAddItem}
                      className="rounded-full border border-[#DBD5CA] bg-white px-6 py-3.5 text-sm font-semibold text-[#1B2A22] hover:bg-[#F2EFE9] transition cursor-pointer"
                    >
                      {user ? "List an item" : "Start sharing"}
                    </button>
                  </div>

                  <div className="mt-5 flex items-center gap-2 text-xs text-[#6B675E]">
                    <FiShield className="h-3.5 w-3.5 text-[#5B7062]" />
                    <span>
                      Verified neighbours · Free or refundable deposit
                    </span>
                  </div>
                </div>

                <div className="hidden lg:col-span-5 lg:block">
                  <div className="aspect-[4/4.2] overflow-hidden rounded-[2rem] border-[7px] border-white/70 shadow-2xl">
                    <img
                      src={HERO_PHOTO_MAIN}
                      alt="Hand tools arranged neatly on a workshop wall"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="w-full border-y border-[#E2DDD3] bg-[#FAF8F4] py-16 lg:py-20">
              <div className="px-6 sm:px-10 lg:px-16 xl:px-20 pb-8 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                    Explore by shelf
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl">
                    What neighbours share most
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => goTo("browse", "all")}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B2A22] hover:text-[#B85D3B] cursor-pointer"
                >
                  See everything <FiArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="px-6 sm:px-10 lg:px-16 xl:px-20">
                <MarqueeTrack
                  tweenRef={shelfTweenRef}
                  className="shelf-marquee"
                >
                  {FEATURED_CATEGORIES.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => goTo("browse", cat.key)}
                      className="group w-[280px] sm:w-[320px] shrink-0 text-left rounded-3xl overflow-hidden bg-white border border-[#E2DDD3] hover:shadow-xl transition cursor-pointer"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-[#EAE5DC]">
                        <img
                          src={cat.image}
                          alt={cat.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      </div>
                      <div className="p-6">
                        <h3 className="font-serif text-xl font-medium text-[#1B2A22]">
                          {cat.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#6B675E]">
                          {cat.subtitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </MarqueeTrack>
              </div>
            </section>

            <section className="w-full px-6 py-16 sm:px-10 lg:px-16 xl:px-20">
              <div className="grid grid-cols-1 items-center gap-12 rounded-[2rem] bg-[#1B2A22] p-8 text-[#FAF8F4] sm:p-12 lg:grid-cols-12">
                <div className="lg:col-span-6 space-y-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8C4B5]">
                    Built on quiet trust
                  </p>
                  <h2 className="font-serif text-3xl font-medium leading-tight sm:text-4xl">
                    Share freely without putting your privacy on a billboard.
                  </h2>
                  <div className="space-y-4">
                    {TRUST_POINTS.map(({ Icon, title, text }) => (
                      <div key={title} className="flex items-start gap-4">
                        <div className="h-10 w-10 shrink-0 rounded-full bg-white/10 flex items-center justify-center text-[#E8C4B5]">
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <h3 className="font-serif text-lg font-medium text-white">
                            {title}
                          </h3>
                          <p className="mt-1 text-xs leading-6 text-[#C9C4B8] sm:text-sm">
                            {text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-6">
                  <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-white/15">
                    <img
                      src={TRUST_PHOTO}
                      alt="Neighbours outdoors"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section
              className="w-full border-t border-[#E2DDD3] bg-[#F2EFE9] px-6 py-16 sm:px-10 lg:px-16 lg:py-24"
              onMouseEnter={() => setIsReviewsPaused(true)}
              onMouseLeave={() => setIsReviewsPaused(false)}
            >
              <div className="mx-auto max-w-6xl">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                      Around the block
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl lg:text-5xl">
                      Notes from neighbours
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => slideStory(-1)}
                      aria-label="Previous neighbour review"
                      className="h-11 w-11 rounded-full border border-[#D8D0C2] bg-[#FAF8F4] text-[#1B2A22] hover:bg-[#1B2A22] hover:text-[#FAF8F4] flex items-center justify-center transition cursor-pointer"
                    >
                      <FiChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => slideStory(1)}
                      aria-label="Next neighbour review"
                      className="h-11 w-11 rounded-full border border-[#D8D0C2] bg-[#FAF8F4] text-[#1B2A22] hover:bg-[#1B2A22] hover:text-[#FAF8F4] flex items-center justify-center transition cursor-pointer"
                    >
                      <FiChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <button
                    type="button"
                    onClick={() => slideStory(-1)}
                    className="hidden lg:flex lg:col-span-3 flex-col justify-between rounded-3xl border border-[#E2DDD3]/80 bg-[#FAF8F4]/55 p-6 text-left opacity-70 hover:opacity-100 transition cursor-pointer"
                  >
                    <p className="font-serif text-sm leading-6 text-[#5A564E] line-clamp-4">
                      “{prevStory.quote}”
                    </p>
                    <div className="pt-4 border-t border-[#E2DDD3]/70 text-xs text-[#7D786E]">
                      <p className="font-semibold text-[#1B2A22]">
                        {prevStory.author}
                      </p>
                      <p>{prevStory.locality}</p>
                    </div>
                  </button>

                  <div className="lg:col-span-6 overflow-hidden rounded-[2rem]">
                    <figure
                      key={`${activeStoryIndex}-${slideDirection}`}
                      className={`${
                        slideDirection >= 0
                          ? "animate-slide-right"
                          : "animate-slide-left"
                      } h-full rounded-[2rem] border border-[#E2DDD3] bg-[#FAF8F4] px-7 py-9 sm:px-10 sm:py-11 flex flex-col justify-between shadow-[0_18px_45px_rgba(27,42,34,0.06)]`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-serif text-5xl leading-none text-[#B85D3B]/35 select-none">
                            “
                          </span>
                          <span className="rounded-full bg-[#F2EFE9] px-3.5 py-1 text-[11px] font-medium text-[#B85D3B]">
                            {activeStory.item}
                          </span>
                        </div>
                        <blockquote className="mt-3 font-serif text-xl sm:text-2xl leading-relaxed text-[#1B2A22]">
                          {activeStory.quote}
                        </blockquote>
                      </div>

                      <figcaption className="mt-8 pt-5 border-t border-[#E2DDD3] flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#1B2A22]">
                            {activeStory.author}
                          </p>
                          <p className="text-xs text-[#7D786E]">
                            {activeStory.locality}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#8A857B]">
                          {String(activeStoryIndex + 1).padStart(2, "0")} /{" "}
                          {String(COMMUNITY_STORIES.length).padStart(2, "0")}
                        </span>
                      </figcaption>
                    </figure>
                  </div>

                  <button
                    type="button"
                    onClick={() => slideStory(1)}
                    className="hidden lg:flex lg:col-span-3 flex-col justify-between rounded-3xl border border-[#E2DDD3]/80 bg-[#FAF8F4]/55 p-6 text-left opacity-70 hover:opacity-100 transition cursor-pointer"
                  >
                    <p className="font-serif text-sm leading-6 text-[#5A564E] line-clamp-4">
                      “{nextStory.quote}”
                    </p>
                    <div className="pt-4 border-t border-[#E2DDD3]/70 text-xs text-[#7D786E]">
                      <p className="font-semibold text-[#1B2A22]">
                        {nextStory.author}
                      </p>
                      <p>{nextStory.locality}</p>
                    </div>
                  </button>
                </div>

                <div className="mt-7 flex items-center justify-center gap-2">
                  {COMMUNITY_STORIES.map((story, idx) => (
                    <button
                      key={story.author}
                      type="button"
                      onClick={() => selectStory(idx)}
                      aria-label={`Read note from ${story.author}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === activeStoryIndex
                          ? "w-9 bg-[#B85D3B]"
                          : "w-2 bg-[#CFC8BC] hover:bg-[#9C9486]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {view === "browse" && (
          <ItemCatalog
            refreshKey={catalogRefreshKey}
            initialCategory={browseCategory}
            onOpenAddItem={handleOpenAddItem}
            onRequestAuth={() => setShowAuthModal(true)}
            onRequestBorrow={handleRequestBorrow}
            onItemDeleted={() => setRequestsRefreshKey((k) => k + 1)}
          />
        )}

        {(view === "about" || view === "guidelines" || view === "contact") && (
          <AboutPage
            section={view}
            onGoToBrowse={() => goTo("browse", "all")}
          />
        )}

        {view === "requests" && user && (
          <RequestsDashboard
            refreshKey={requestsRefreshKey}
            onRequestBorrow={handleRequestBorrow}
          />
        )}

        {view === "account" && user && (
          <AccountPage
            onOpenAddItem={handleOpenAddItem}
            onGoToBrowse={() => goTo("browse", "all")}
            onGoToRequests={() => goTo("requests")}
          />
        )}

        {isWorkspaceView && !user && (
          <div className="mx-auto max-w-xl px-6 py-24 text-center space-y-4">
            <h2 className="font-serif text-3xl text-[#1B2A22]">Member area</h2>
            <p className="text-sm text-[#6B675E]">
              Sign in to view your requests and profile.
            </p>
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="rounded-full bg-[#1B2A22] px-6 py-3 text-xs font-semibold text-[#FAF8F4] cursor-pointer"
            >
              Sign in
            </button>
          </div>
        )}
      </main>

      <footer className="w-full bg-[#1B2A22] text-[#E6E2D8] border-t border-white/10">
        <div className="mx-auto w-full max-w-7xl px-6 pt-16 pb-10 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 gap-10 border-b border-white/12 pb-12 md:grid-cols-12">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <KinKitLogo variant="light" className="h-9 w-9" />
                <span className="font-serif text-2xl font-medium text-white">
                  KinKit
                </span>
              </div>
              <p className="max-w-sm text-sm leading-7 text-[#C4BFB3]">
                A calm neighbourhood site for sharing tools, books, kitchen
                extras, and outdoor gear—with clear pickup and return points.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/8 px-3.5 py-1.5 text-xs text-[#E8C4B5]">
                <FiMapPin className="h-3.5 w-3.5" />
                <span>Guwahati, Assam · Local communities</span>
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9BA69E]">
                Site
              </h3>
              <ul className="space-y-2.5 text-sm text-[#DED9CE]">
                {websiteNav.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => goTo(item.id)}
                      className="hover:text-[#E8C4B5] transition cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9BA69E]">
                Sharing &amp; access
              </h3>
              <ul className="space-y-2.5 text-sm text-[#DED9CE]">
                {user ? (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={handleOpenAddItem}
                        className="hover:text-[#E8C4B5] transition cursor-pointer"
                      >
                        List an item
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => goTo("requests")}
                        className="hover:text-[#E8C4B5] transition cursor-pointer"
                      >
                        Manage requests
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => goTo("account")}
                        className="hover:text-[#E8C4B5] transition cursor-pointer"
                      >
                        Profile &amp; handoff times
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="hover:text-[#E8C4B5] transition cursor-pointer"
                      >
                        Sign out
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={() => setShowAuthModal(true)}
                        className="hover:text-[#E8C4B5] transition cursor-pointer"
                      >
                        Sign in
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setShowAuthModal(true)}
                        className="hover:text-[#E8C4B5] transition cursor-pointer"
                      >
                        Create a neighbour account
                      </button>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9BA69E]">
            <p>
              © {new Date().getFullYear()} KinKit · Crafted by Sutanjoy
              Bhattacharjee.
            </p>
            <p>Built for neighbours, not warehouses.</p>
          </div>
        </div>
      </footer>

      {showLogoutModal && !user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16221B]/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowLogoutModal(false);
          }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-[#FAF8F4] border border-[#E2DDD3] shadow-2xl p-8 text-center">
            <KinKitLogo className="mx-auto h-12 w-12" />
            <h2 className="mt-4 font-serif text-3xl font-medium text-[#1B2A22]">
              Signed out.
            </h2>
            <p className="mt-2 text-sm text-[#635F56]">
              You have been logged out safely.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowLogoutModal(false);
                  setShowAuthModal(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#1B2A22] px-5 py-3 text-xs font-semibold text-[#FAF8F4] cursor-pointer"
              >
                <FiLogIn className="h-4 w-4" /> Log in again
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 rounded-full border border-[#CFC8BC] bg-white px-5 py-3 text-xs font-semibold text-[#1B2A22] cursor-pointer"
              >
                Stay on Home
              </button>
            </div>
          </div>
        </div>
      )}

      {showAuthModal && !user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16221B]/65 backdrop-blur-sm p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAuthModal(false);
          }}
        >
          <div className="relative w-full max-w-4xl my-auto">
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              className="absolute -right-2 -top-2 z-20 h-9 w-9 rounded-full bg-[#FAF8F4] border border-[#E2DDD3] shadow-lg text-[#4E4A42] flex items-center justify-center cursor-pointer"
              aria-label="Close sign-in dialog"
            >
              <FiX className="h-4 w-4" />
            </button>
            <AuthForm onSuccess={() => setShowAuthModal(false)} />
          </div>
        </div>
      )}

      <AddItemModal
        isOpen={showAddItemModal && Boolean(user)}
        onClose={() => setShowAddItemModal(false)}
        onGoToAccount={() => {
          setShowAddItemModal(false);
          goTo("account");
        }}
        onCreated={() => {
          setCatalogRefreshKey((k) => k + 1);
          goTo("browse", "all");
        }}
      />

      <BorrowRequestModal
        item={selectedItem}
        existingRequest={selectedBorrowRequest}
        isOpen={Boolean(selectedItem) && Boolean(user)}
        onClose={() => {
          setSelectedItem(null);
          setSelectedBorrowRequest(null);
        }}
        onGoToAccount={() => {
          setSelectedItem(null);
          setSelectedBorrowRequest(null);
          goTo("account");
        }}
        onRequested={() => {
          setCatalogRefreshKey((k) => k + 1);
          setRequestsRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </AuthProvider>
  );
}
