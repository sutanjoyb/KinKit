import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
const HERO_PHOTO_CAMP =
  "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=800&q=85";
const HERO_PHOTO_KITCHEN =
  "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=85";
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
    text: "Your WhatsApp, phone number, or pickup landmark stays hidden until you personally approve a borrow request.",
  },
  {
    Icon: FiCalendar,
    title: "No double-bookings",
    text: "Once a request is accepted, those dates lock automatically in the database so two neighbours never clash.",
  },
  {
    Icon: FiCheckCircle,
    title: "Clear return handoff",
    text: "Both sides track the status from pending to approved, returned, and completed in one calm dashboard.",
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
      "I love that nobody sees my phone number until I approve the request. It feels thoughtful and genuinely safe.",
    author: "Anirban K.",
    locality: "Zoo Road Gardens",
    item: "Design Books",
  },
  {
    quote:
      "Baked a birthday cake with a stand mixer from two lanes over—saved ₹18,000 and met a great neighbour.",
    author: "Nandini P.",
    locality: "Greenwood Enclave",
    item: "Stand Mixer",
  },
  {
    quote:
      "Needed a 6-ft ladder to clear gutters before monsoon. Picked it up at 7 AM and dropped it back by sunset.",
    author: "Debashis M.",
    locality: "Beltola Residency",
    item: "Aluminum Ladder",
  },
  {
    quote:
      "The date-lock check stopped two overlapping weekend requests automatically. Zero awkward messages.",
    author: "Priyanka B.",
    locality: "Six Mile Heights",
    item: "Cooler Box",
  },
  {
    quote:
      "Swapped three travel guides and a camera tripod for a Kaziranga weekend. Everything felt effortless.",
    author: "Taufique R.",
    locality: "Zoo Road Gardens",
    item: "Camera Tripod",
  },
  {
    quote:
      "Clear pickup notes at Gate 2 made handoffs fast even when I was juggling evening errands.",
    author: "Rituparna H.",
    locality: "Greenwood Enclave",
    item: "Pressure Washer",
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
  const [isTransitioningStory, setIsTransitioningStory] = useState(false);

  const homeRef = useRef(null);
  const shelfTweenRef = useRef(null);
  const deckFrontRef = useRef(null);
  const prevUserRef = useRef(user);
  const viewContainerRef = useRef(null);
  const navSweepRef = useRef(null);
  const hasMountedViewRef = useRef(false);

  useEffect(() => {
    if (!isMobileNavOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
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
    await signOut();
    setSelectedItem(null);
    setSelectedBorrowRequest(null);
    setShowAddItemModal(false);
    setView("home");
    setShowLogoutModal(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleReloginFromModal() {
    setShowLogoutModal(false);
    setShowAuthModal(true);
  }

  function cycleStory(direction = 1) {
    if (isTransitioningStory) return;
    setIsTransitioningStory(true);

    const nextIndex =
      (activeStoryIndex + direction + COMMUNITY_STORIES.length) %
      COMMUNITY_STORIES.length;

    if (!deckFrontRef.current) {
      setActiveStoryIndex(nextIndex);
      setIsTransitioningStory(false);
      return;
    }

    gsap.to(deckFrontRef.current, {
      x: direction > 0 ? -45 : 45,
      opacity: 0,
      scale: 0.97,
      duration: 0.35,
      ease: "power2.in",
      onComplete: () => {
        setActiveStoryIndex(nextIndex);
        gsap.fromTo(
          deckFrontRef.current,
          { x: direction > 0 ? 45 : -45, opacity: 0, scale: 0.97 },
          {
            x: 0,
            opacity: 1,
            scale: 1,
            duration: 0.65,
            ease: "power3.out",
            onComplete: () => setIsTransitioningStory(false),
          },
        );
      },
    });
  }

  useEffect(() => {
    if (loading || view !== "home") return;
    const timer = setInterval(() => cycleStory(1), 5200);
    return () => clearInterval(timer);
  }, [loading, view, activeStoryIndex, isTransitioningStory]);

  useLayoutEffect(() => {
    if (loading || view !== "home" || !homeRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 24,
        opacity: 0,
        duration: 0.8,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.to(".hero-float", {
        y: -8,
        duration: 3.4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.6,
      });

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
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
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
            duration: 0.55,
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
      setShowAuthModal(true);
      return;
    }
    if (!isValidPhoneNumber(profile?.phone_number)) {
      goTo("account");
      return;
    }
    setShowAddItemModal(true);
  }

  function handleRequestBorrow(item, existingRequest = null) {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!isValidPhoneNumber(profile?.phone_number)) {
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
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-[#E2DDD3] border-t-[#1B2A22] rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-sm text-[#6B675E]">Opening KinKit…</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "home", label: "Home" },
    { id: "browse", label: "Browse" },
    ...(user ? [{ id: "requests", label: "Requests" }] : []),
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

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FAF8F4] text-[#1B2A22] overflow-x-hidden">
      <header className="sticky top-0 z-40 w-full bg-[#1B2A22] text-[#FAF8F4] border-b border-white/10 shadow-[0_6px_24px_rgba(22,34,27,0.14)]">
        <div className="mx-auto flex h-[68px] sm:h-[76px] w-full items-center justify-between px-4 sm:px-8 lg:px-16 xl:px-20">
          {/* Left: Brand */}
          <button
            type="button"
            onClick={() => goTo("home")}
            className="group flex shrink-0 items-center gap-2.5 cursor-pointer"
          >
            <KinKitLogo
              variant="light"
              className="h-8 w-8 sm:h-9 sm:w-9 transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-serif text-[22px] font-medium tracking-tight text-[#FAF8F4]">
              KinKit
            </span>
          </button>

          {/* Center: Clean Links with Terracotta Active Dot */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-2"
          >
            {navItems.map((item) => {
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative px-4 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? "text-[#FAF8F4]"
                      : "text-[#B8C0B6] hover:text-[#FAF8F4]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-1/2 -bottom-0.5 h-1 w-1 -translate-x-1/2 rounded-full bg-[#E8C4B5] transition-all duration-300 ${
                      isActive ? "opacity-100 scale-100" : "opacity-0 scale-0"
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right: Auth / Avatar & Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            {user ? (
              <button
                type="button"
                onClick={() => goTo("account")}
                title={profile?.full_name || "Account"}
                aria-label="Open account page"
                className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                  view === "account"
                    ? "bg-[#B85D3B] text-[#FAF8F4] ring-2 ring-[#E8C4B5]/60 ring-offset-2 ring-offset-[#1B2A22]"
                    : "bg-[#FAF8F4] text-[#1B2A22] hover:bg-[#B85D3B] hover:text-[#FAF8F4]"
                }`}
              >
                {avatarInitials}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="hidden sm:inline-block text-sm font-medium text-[#D4CFC4] hover:text-[#FAF8F4] transition cursor-pointer"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="rounded-full bg-[#FAF8F4] px-5 py-2 text-xs font-semibold text-[#1B2A22] hover:bg-[#E8C4B5] transition-colors duration-300 cursor-pointer"
                >
                  Join KinKit
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsMobileNavOpen((open) => !open)}
              className="lg:hidden h-9 w-9 rounded-full border border-white/20 text-[#FAF8F4] flex items-center justify-center transition hover:bg-white/10 cursor-pointer"
              aria-label={
                isMobileNavOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={isMobileNavOpen}
              aria-controls="mobile-navigation"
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
            aria-label="Close navigation menu"
          />
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            aria-modal="true"
            role="dialog"
            className="mobile-nav-drawer absolute right-0 top-0 flex h-full w-[min(85vw,360px)] flex-col border-l border-[#E2DDD3] bg-[#FAF8F4] px-5 pb-6 pt-5 shadow-2xl"
          >
            <div className="mb-7 flex items-center justify-between border-b border-[#E2DDD3] pb-5">
              <span className="font-serif text-xl font-medium text-[#1B2A22]">
                Menu
              </span>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EFE9] text-[#1B2A22] transition hover:bg-[#E2DDD3] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.id)}
                  aria-current={view === item.id ? "page" : undefined}
                  className={`w-full rounded-xl px-4 py-3 text-left text-sm font-medium transition cursor-pointer ${
                    view === item.id
                      ? "bg-[#1B2A22] text-[#FAF8F4]"
                      : "text-[#5A564E] hover:bg-[#F2EFE9] hover:text-[#1B2A22]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}

      <div
        ref={navSweepRef}
        aria-hidden="true"
        className="sticky top-[64px] sm:top-[76px] z-30 h-[2px] w-full bg-[#B85D3B] origin-left opacity-0 pointer-events-none"
      />

      <main ref={viewContainerRef} className="flex-1 w-full">
        {view === "home" && (
          <div ref={homeRef} className="w-full">
            <section className="relative w-full bg-[#FAF8F4]">
              <div className="w-full px-6 py-14 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
                <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-[#D9CFC1] bg-white/50 px-4 py-2">
                      <span className="h-2 w-2 rounded-full bg-[#B85D3B]" />
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A5945]">
                        {user
                          ? `Signed in · ${profile?.full_name || "Neighbour"}`
                          : "Built for local streets"}
                      </p>
                    </div>

                    <h1 className="hero-stagger mt-6 max-w-3xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-[#1B2A22] sm:text-5xl lg:text-6xl xl:text-7xl">
                      Borrow the ladder. Return it with a{" "}
                      <span className="font-normal italic text-[#B85D3B]">
                        story.
                      </span>
                    </h1>

                    <p className="hero-stagger mt-6 max-w-2xl text-sm leading-8 text-[#635F56] sm:text-base">
                      Most things we buy spend 360 days a year in a cupboard.
                      KinKit lets you borrow what you need from a neighbour down
                      the road—and lend out what&apos;s sitting idle in yours.
                    </p>

                    <div className="hero-stagger mt-8 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => goTo("browse", "all")}
                        className="group inline-flex items-center gap-2.5 rounded-full bg-[#1B2A22] px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] transition-colors duration-300 cursor-pointer"
                      >
                        <span>Browse the catalog</span>
                        <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenAddItem}
                        className="rounded-full border border-[#DBD5CA] bg-white px-6 py-3.5 text-sm font-semibold text-[#1B2A22] hover:bg-[#F2EFE9] transition cursor-pointer"
                      >
                        {user ? "List an item" : "Start sharing"}
                      </button>
                    </div>

                    <div className="hero-stagger mt-5 flex items-center gap-2 text-xs text-[#6B675E]">
                      <FiShield className="h-3.5 w-3.5 text-[#5B7062]" />
                      <span>
                        Row-level verified accounts · Free or refundable deposit
                      </span>
                    </div>
                  </div>

                  {/* Editorial Hero Photo Trio */}
                  <div className="relative hidden lg:col-span-5 lg:block">
                    <div className="relative pb-10 pr-6">
                      <div className="aspect-[4/4.2] overflow-hidden rounded-[2rem] border-[7px] border-white/70 shadow-2xl">
                        <img
                          src={HERO_PHOTO_MAIN}
                          alt="Hand tools arranged neatly on a workshop wall"
                          className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                        />
                      </div>

                      {/* Top-right kitchen/baking frame */}
                      <div className="hero-float group absolute -right-2 -top-6 z-10 w-36 xl:w-40 overflow-hidden rounded-2xl border-[5px] border-[#FAF8F4] bg-white shadow-xl">
                        <div className="aspect-[4/3] overflow-hidden bg-[#EAE5DC]">
                          <img
                            src={HERO_PHOTO_KITCHEN}
                            alt="Kitchen appliances and baking gear shared locally"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="px-3 py-2">
                          <p className="font-serif text-xs font-medium text-[#1B2A22]">
                            Kitchen extras
                          </p>
                          <p className="text-[10px] text-[#7D786E]">
                            Mixers &amp; tins
                          </p>
                        </div>
                      </div>

                      {/* Bottom-left camping/outdoor frame */}
                      <div className="hero-float group absolute -bottom-2 -left-7 z-10 w-40 xl:w-44 overflow-hidden rounded-2xl border-[5px] border-[#FAF8F4] bg-white shadow-2xl">
                        <div className="aspect-[4/3] overflow-hidden bg-[#EAE5DC]">
                          <img
                            src={HERO_PHOTO_CAMP}
                            alt="Camping tent pitched outdoors for a weekend trip"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="px-3 py-2">
                          <p className="font-serif text-xs font-medium text-[#1B2A22]">
                            Weekend gear
                          </p>
                          <p className="text-[10px] text-[#7D786E]">
                            Tents &amp; packs
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="w-full border-b border-[#E2DDD3] bg-[#FAF8F4] py-16 sm:py-20 lg:py-24">
              <div className="w-full px-6 sm:px-10 lg:px-16 xl:px-20 pb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                    Explore by shelf
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl lg:text-5xl">
                    What neighbours share most
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => goTo("browse", "all")}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B2A22] hover:text-[#B85D3B] transition cursor-pointer"
                >
                  See everything
                  <FiArrowRight className="h-4 w-4" />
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
                      className="group w-[280px] sm:w-[320px] shrink-0 text-left rounded-3xl overflow-hidden bg-white border border-[#E2DDD3] hover:shadow-xl transition-all duration-300 cursor-pointer"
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
                        <p className="mt-1.5 text-xs leading-6 text-[#6B675E]">
                          {cat.subtitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </MarqueeTrack>
              </div>
            </section>

            <section className="w-full bg-[#F2EFE9] px-6 py-16 sm:px-10 lg:px-16 lg:py-24 xl:px-20">
              <div className="max-w-2xl mb-12">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                  How it works
                </p>
                <h2 className="mt-3 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl lg:text-5xl">
                  Simple enough for a quick weekend fix.
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
                {[
                  {
                    num: "01",
                    title: "Spot what you need",
                    text: "Search tools, books, kitchen appliances, and outdoor gear listed by people in your own locality.",
                  },
                  {
                    num: "02",
                    title: "Pick dates & say hello",
                    text: "Send a friendly borrow request. Once approved, the dates lock automatically and contact details unlock.",
                  },
                  {
                    num: "03",
                    title: "Return it ready for the next home",
                    text: "Bring it back on time, mark it returned, and leave the neighbourhood a little more connected than before.",
                  },
                ].map((step) => (
                  <div
                    key={step.num}
                    className="rounded-3xl border border-[#E0D9CE] bg-[#FAF8F4] p-7 sm:p-8"
                  >
                    <span className="font-serif italic text-2xl text-[#B85D3B]">
                      {step.num}
                    </span>
                    <h3 className="mt-4 font-serif text-2xl font-medium text-[#1B2A22]">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-[#635F56]">
                      {step.text}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="w-full px-6 py-16 sm:px-10 lg:px-16 lg:py-24 xl:px-20">
              <div className="grid grid-cols-1 items-center gap-12 rounded-[2rem] bg-[#1B2A22] p-8 text-[#FAF8F4] sm:p-12 lg:grid-cols-12 lg:p-14 xl:p-16 overflow-hidden">
                <div className="lg:col-span-6 space-y-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8C4B5]">
                    Built on quiet trust
                  </p>
                  <h2 className="font-serif text-3xl font-medium leading-tight sm:text-4xl xl:text-5xl">
                    Share freely without putting your privacy on a billboard.
                  </h2>
                  <p className="text-sm leading-8 text-[#D4CFC4] sm:text-base">
                    Behind the warm interface sits Supabase Auth and strict Row
                    Level Security, so every request, date lock, and phone
                    number stays scoped to the two neighbours involved.
                  </p>

                  <div className="pt-2 space-y-5">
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
                  <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
                    <img
                      src={TRUST_PHOTO}
                      alt="Neighbours smiling together outdoors"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="w-full border-t border-[#E2DDD3] bg-[#F2EFE9] px-6 py-16 sm:px-10 lg:px-16 lg:py-24 xl:px-20 overflow-hidden">
              <div className="w-full max-w-5xl mx-auto">
                <div className="text-center mb-10">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                    Around the block
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl lg:text-5xl">
                    Notes from neighbours
                  </h2>
                  <p className="mt-4 max-w-md mx-auto text-sm leading-7 text-[#6B675E]">
                    Little stories of sharing, trust, and making everyday life
                    easier.
                  </p>
                </div>
                <div className="w-full max-w-2xl mx-auto">
                  <figure
                    ref={deckFrontRef}
                    className="relative w-full min-h-[280px] sm:min-h-[300px] rounded-[2rem] border border-[#E2DDD3] bg-[#FAF8F4] shadow-[0_15px_45px_rgba(27,42,34,0.06)] px-7 py-8 sm:px-10 sm:py-10 flex flex-col justify-between text-center"
                  >
                    <div className="font-serif text-6xl leading-none text-[#B85D3B]/30">
                      “
                    </div>
                    <blockquote className="font-serif text-lg leading-relaxed text-[#1B2A22] sm:text-xl lg:text-2xl max-w-xl mx-auto">
                      {activeStory.quote}
                    </blockquote>
                    <figcaption className="mt-8 pt-6 border-t border-[#E2DDD3]">
                      <p className="text-base font-semibold text-[#1B2A22]">
                        {activeStory.author}
                      </p>
                      <p className="mt-1 text-xs text-[#7D786E]">
                        {activeStory.locality}
                      </p>
                      <span className="inline-flex mt-3 rounded-full bg-[#F2EFE9] px-5 py-2 text-xs font-medium text-[#B85D3B]">
                        Shared: {activeStory.item}
                      </span>
                    </figcaption>
                  </figure>

                  <div className="flex justify-center items-center gap-2 mt-7">
                    {COMMUNITY_STORIES.map((story, idx) => (
                      <button
                        key={`${story.author}-${idx}`}
                        type="button"
                        disabled={isTransitioningStory}
                        onClick={() => {
                          if (isTransitioningStory || idx === activeStoryIndex)
                            return;
                          const direction = idx > activeStoryIndex ? 1 : -1;
                          setIsTransitioningStory(true);
                          gsap.to(deckFrontRef.current, {
                            x: direction > 0 ? -35 : 35,
                            opacity: 0,
                            scale: 0.97,
                            duration: 0.3,
                            ease: "power2.in",
                            onComplete: () => {
                              setActiveStoryIndex(idx);
                              gsap.fromTo(
                                deckFrontRef.current,
                                {
                                  x: direction > 0 ? 35 : -35,
                                  opacity: 0,
                                  scale: 0.97,
                                },
                                {
                                  x: 0,
                                  opacity: 1,
                                  scale: 1,
                                  duration: 0.6,
                                  ease: "power3.out",
                                  onComplete: () =>
                                    setIsTransitioningStory(false),
                                },
                              );
                            },
                          });
                        }}
                        aria-label={`Read note from ${story.author}`}
                        className={`h-2 rounded-full transition-all duration-500 cursor-pointer disabled:cursor-default ${
                          idx === activeStoryIndex
                            ? "w-9 bg-[#B85D3B]"
                            : "w-2 bg-[#CFC8BC] hover:bg-[#9C9486]"
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-center text-[11px] text-[#9A9387] mt-4 tracking-wide">
                    {String(activeStoryIndex + 1).padStart(2, "0")} /{" "}
                    {String(COMMUNITY_STORIES.length).padStart(2, "0")}
                  </p>
                </div>
              </div>
            </section>

            <section className="w-full px-6 py-16 sm:px-10 lg:px-16 lg:py-24 xl:px-20 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                Start small
              </p>
              <h2 className="mt-3 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl lg:text-5xl">
                Have one useful thing sitting idle?
              </h2>
              <p className="mt-4 max-w-xl mx-auto text-sm leading-8 text-[#635F56] sm:text-base">
                List a ladder, a baking tin, or a spare tent in under a minute
                and help someone on your street skip an unnecessary purchase.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={handleOpenAddItem}
                  className="rounded-full bg-[#1B2A22] px-8 py-3.5 text-sm font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] transition-colors duration-300 cursor-pointer"
                >
                  {user ? "List an item" : "Join KinKit"}
                </button>
                <button
                  type="button"
                  onClick={() => goTo("browse", "all")}
                  className="rounded-full border border-[#CFC8BC] px-8 py-3.5 text-sm font-semibold text-[#1B2A22] hover:bg-[#F2EFE9] transition cursor-pointer"
                >
                  Explore catalog
                </button>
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
      </main>

      <footer className="w-full bg-[#1B2A22] text-[#E6E2D8]">
        <div className="w-full px-6 py-16 sm:px-10 lg:px-16 xl:px-20 pb-10">
          <div className="grid grid-cols-1 gap-10 border-b border-white/15 pb-12 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-2.5">
                <KinKitLogo variant="light" className="h-9 w-9" />
                <span className="font-serif text-2xl font-medium text-white">
                  KinKit
                </span>
              </div>
              <p className="mt-4 max-w-md text-sm leading-7 text-[#C4BFB3]">
                A quiet, reliable way for neighbours to share everyday tools,
                books, kitchen extras, and outdoor gear—without buying
                everything twice.
              </p>
              <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-[#E8C4B5]">
                <FiMapPin className="h-3.5 w-3.5" />
                Made for local communities
              </p>
            </div>

            <div className="lg:col-span-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9BA69E]">
                Explore
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#DED9CE]">
                <li>
                  <button
                    type="button"
                    onClick={() => goTo("home")}
                    className="hover:text-white transition cursor-pointer"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goTo("browse", "all")}
                    className="hover:text-white transition cursor-pointer"
                  >
                    Browse catalog
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goTo("about")}
                    className="hover:text-white transition cursor-pointer"
                  >
                    About
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goTo("guidelines")}
                    className="hover:text-white transition cursor-pointer"
                  >
                    Guidelines
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => goTo("contact")}
                    className="hover:text-white transition cursor-pointer"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9BA69E]">
                Member
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#DED9CE]">
                {user ? (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={handleOpenAddItem}
                        className="hover:text-white transition cursor-pointer"
                      >
                        List an item
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => goTo("requests")}
                        className="hover:text-white transition cursor-pointer"
                      >
                        Requests
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => goTo("account")}
                        className="hover:text-white transition cursor-pointer"
                      >
                        Account &amp; contact
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="hover:text-white transition cursor-pointer"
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
                        className="hover:text-white transition cursor-pointer"
                      >
                        Sign in
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setShowAuthModal(true)}
                        className="hover:text-white transition cursor-pointer"
                      >
                        Join KinKit
                      </button>
                    </li>
                  </>
                )}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9BA69E]">
                About this build
              </h4>
              <p className="mt-4 text-xs leading-6 text-[#C4BFB3]">
                KinKit is a community-driven resource-sharing platform designed
                to make borrowing and lending easier, safer, and more accessible
                through modern web technologies.
              </p>
              <p className="mt-4 inline-flex items-center rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#FAF8F4]">
                Sutanjoy Bhattacharjee
              </p>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9BA69E]">
            <p>
              © {new Date().getFullYear()} KinKit · Sutanjoy Bhattacharjee. All
              rights reserved.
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
          aria-label="Signed out of KinKit"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowLogoutModal(false);
          }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-[#FAF8F4] border border-[#E2DDD3] shadow-2xl p-8 text-center animate-modal-in">
            <button
              type="button"
              onClick={() => setShowLogoutModal(false)}
              className="absolute right-4 top-4 h-9 w-9 rounded-full bg-[#EFEBE3] text-[#4E4A42] hover:bg-[#E2DDD3] flex items-center justify-center transition cursor-pointer"
              aria-label="Close signed out modal"
            >
              <FiX className="h-4 w-4" />
            </button>

            <KinKitLogo className="mx-auto h-14 w-14 shadow-md" />

            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B85D3B]">
              Signed out
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#1B2A22]">
              Thanks for using KinKit.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#635F56]">
              You have been logged out safely. Whenever you&apos;re ready to
              borrow or share again, your street is right here.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleReloginFromModal}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#1B2A22] px-6 py-3 text-sm font-semibold text-[#FAF8F4] hover:bg-[#B85D3B] transition-colors cursor-pointer"
              >
                <FiLogIn className="h-4 w-4" />
                Log in again
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 rounded-full border border-[#CFC8BC] bg-white px-6 py-3 text-sm font-semibold text-[#1B2A22] hover:bg-[#F2EFE9] transition cursor-pointer"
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
              className="absolute -right-2 -top-2 sm:-right-3 sm:-top-3 z-20 h-9 w-9 rounded-full bg-[#FAF8F4] border border-[#E2DDD3] shadow-lg text-[#4E4A42] hover:bg-white hover:rotate-90 transition flex items-center justify-center cursor-pointer"
              aria-label="Close authentication modal"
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
      <AppContent />
    </AuthProvider>
  );
}
