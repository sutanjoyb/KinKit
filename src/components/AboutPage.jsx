import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiLock,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiSend,
  FiShield,
  FiArrowUpRight,
  FiHeart,
  FiUsers,
  FiPackage,
  FiRefreshCw,
  FiCoffee,
  FiGlobe,
} from "react-icons/fi";
import KinKitLogo from "./KinKitLogo";

gsap.registerPlugin(ScrollTrigger);

const CONTACT_EMAIL = "sutanjoyb@gmail.com";

const HERO_CONTENT = {
  about: {
    eyebrow: "A little about us",
    titleStart: "Built for streets,",
    titleAccent: "not warehouses.",
    description:
      "Most things we buy spend 360 days a year in a cupboard. KinKit gives neighbours a quiet, privacy-first way to share everyday tools, books, kitchen extras, and outdoor gear.",
    badge: "Built for local communities",
    image:
      "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "People collaborating around a neighbourhood table",
    extraImages: [
      {
        src: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=85",
        alt: "Neighbours gathering together outdoors",
        label: "Street roots",
        sub: "Local trust",
      },
      {
        src: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=85",
        alt: "Shared kitchenware and baking tools",
        label: "Everyday shelves",
        sub: "Less waste",
      },
    ],
  },
  guidelines: {
    eyebrow: "The KinKit promise",
    titleStart: "Simple rules for",
    titleAccent: "good neighbours.",
    description:
      "A sharing community works best when everyone feels respected. These simple guidelines help make every exchange thoughtful, safe, and reliable.",
    badge: "Mutual trust & respect",
    image:
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Hands carefully working with workshop supplies",
    extraImages: [
      {
        src: "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=85",
        alt: "Checked tools lined up on a bench",
        label: "Condition check",
        sub: "Honest notes",
      },
      {
        src: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=85",
        alt: "Outdoor tent packed for a timely return",
        label: "On-time return",
        sub: "Clean handoff",
      },
    ],
  },
  contact: {
    eyebrow: "Let's talk",
    titleStart: "Say hello or",
    titleAccent: "reach out.",
    description:
      "Have an idea, spotted something that needs fixing, or want to bring KinKit to your locality? I'd love to hear from you.",
    badge: "Direct creator inbox",
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A laptop on a calm workspace",
    extraImages: [
      {
        src: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=85",
        alt: "Open notebooks and community guides",
        label: "Locality notes",
        sub: "New areas",
      },
      {
        src: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=85",
        alt: "Garden shears and calm courtyard greenery",
        label: "Field feedback",
        sub: "Open inbox",
      },
    ],
  },
};

const GUIDELINES = [
  {
    Icon: FiCheckCircle,
    number: "01",
    title: "Be honest about condition",
    text: "Note any scratches, missing bits, or quirks when listing an item. A clear description helps neighbours know exactly what to expect before picking it up.",
    detail: "Clear listings build confidence.",
  },
  {
    Icon: FiClock,
    number: "02",
    title: "Return on time, clean",
    text: "Respect the agreed return date. If you need an extra day, message the owner early—and return tools, tents, or kitchenware in good condition.",
    detail: "Respect other people's time.",
  },
  {
    Icon: FiLock,
    number: "03",
    title: "Keep handoffs private",
    text: "Never post your phone number or home address in public item descriptions. Share personal contact details only through approved borrowing requests.",
    detail: "Privacy comes first.",
  },
  {
    Icon: FiShield,
    number: "04",
    title: "Respect deposits & care",
    text: "If an item carries a refundable deposit, confirm its condition together during pickup and return so both sides feel comfortable.",
    detail: "Handle every item with care.",
  },
];

const CONTACT_TOPICS = [
  "General feedback",
  "Add a new locality",
  "Report a bug or issue",
  "Collaboration",
];

const HOW_IT_WORKS = [
  {
    Icon: FiPackage,
    number: "01",
    title: "List what you own",
    text: "Add an item, describe its condition, set availability, and decide how you'd like it to be borrowed.",
  },
  {
    Icon: FiUsers,
    number: "02",
    title: "Find a neighbour",
    text: "Explore the local catalog and discover useful things shared by people in your community.",
  },
  {
    Icon: FiRefreshCw,
    number: "03",
    title: "Borrow and return",
    text: "Send a request, coordinate the handoff, and return the item so someone else can enjoy it too.",
  },
];

const VALUES = [
  {
    Icon: FiHeart,
    title: "Community over consumption",
    text: "Make better use of the things we already own.",
  },
  {
    Icon: FiShield,
    title: "Privacy by design",
    text: "Personal details should stay personal.",
  },
  {
    Icon: FiGlobe,
    title: "Local connections",
    text: "Build useful connections, one neighbourhood at a time.",
  },
];

function HeroMediaPattern({ section, hero }) {
  const [firstExtra, secondExtra] = hero.extraImages;

  if (section === "guidelines") {
    return (
      <div className="hero-image relative hidden lg:col-span-5 lg:block">
        <div className="relative pt-8 pr-6">
          <div className="about-float group absolute right-0 top-0 z-10 w-44 rotate-2 rounded-2xl border border-[#D9CFC1] bg-[#FAF8F4] p-2 shadow-xl">
            <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[#EAE5DC]">
              <img
                src={firstExtra.src}
                alt={firstExtra.alt}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[10px]">
              <span className="font-semibold text-[#1B2A22]">
                {firstExtra.label}
              </span>
              <span className="text-[#9A5C43]">{firstExtra.sub}</span>
            </div>
          </div>

          <div className="aspect-[4/4.2] overflow-hidden rounded-[2rem] border-[7px] border-white/70 shadow-2xl">
            <img
              src={hero.image}
              alt={hero.imageAlt}
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>

          <div className="about-float group absolute -bottom-4 left-4 z-10 flex items-center gap-3 rounded-2xl border-2 border-[#B85D3B]/30 bg-[#1B2A22] p-2.5 pr-4 text-[#FAF8F4] shadow-2xl">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
              <img
                src={secondExtra.src}
                alt={secondExtra.alt}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div>
              <p className="font-serif text-xs font-medium">
                {secondExtra.label}
              </p>
              <p className="text-[10px] text-[#E8C4B5]">{secondExtra.sub}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === "contact") {
    return (
      <div className="hero-image relative hidden lg:col-span-5 lg:block">
        <div className="relative pb-8 pl-6">
          <div className="about-float group absolute -left-3 top-6 z-10 w-44 rounded-2xl border border-[#E2DDD3] bg-white p-2 shadow-xl">
            <div className="aspect-[16/9] overflow-hidden rounded-xl bg-[#EAE5DC]">
              <img
                src={firstExtra.src}
                alt={firstExtra.alt}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <p className="mt-1.5 px-1 font-serif text-[11px] font-medium text-[#1B2A22]">
              {firstExtra.label}
            </p>
          </div>

          <div className="aspect-[4/4.2] overflow-hidden rounded-[2rem] border-[7px] border-white/70 shadow-2xl">
            <img
              src={hero.image}
              alt={hero.imageAlt}
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>

          <div className="about-float group absolute -bottom-2 -right-3 z-10 w-28 rounded-2xl border border-[#D9CFC1] bg-[#FAF8F4] p-1.5 shadow-2xl">
            <div className="aspect-[3/4] overflow-hidden rounded-xl bg-[#EAE5DC]">
              <img
                src={secondExtra.src}
                alt={secondExtra.alt}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <p className="mt-1 text-center text-[9px] font-semibold uppercase tracking-wider text-[#8A5945]">
              {secondExtra.label}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hero-image relative hidden lg:col-span-5 lg:block">
      <div className="relative py-4">
        <div className="about-float group absolute -left-6 -top-2 z-10 w-36 -rotate-3 rounded-2xl border-[4px] border-white bg-[#FAF8F4] p-1.5 shadow-xl">
          <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#EAE5DC]">
            <img
              src={firstExtra.src}
              alt={firstExtra.alt}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
          <p className="mt-1 px-1 text-[10px] font-medium text-[#1B2A22]">
            {firstExtra.label}
          </p>
        </div>

        <div className="aspect-[4/4.2] overflow-hidden rounded-[2rem] border-[7px] border-white/70 shadow-2xl">
          <img
            src={hero.image}
            alt={hero.imageAlt}
            className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
          />
        </div>

        <div className="about-float group absolute -bottom-5 right-4 z-10 w-32 rotate-2 rounded-2xl border-2 border-[#B85D3B]/40 bg-[#FAF8F4] p-1.5 shadow-2xl">
          <div className="aspect-square overflow-hidden rounded-xl bg-[#EAE5DC]">
            <img
              src={secondExtra.src}
              alt={secondExtra.alt}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
          <p className="mt-1 px-1 text-[9px] font-semibold uppercase tracking-wider text-[#B85D3B]">
            {secondExtra.label}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AboutPage({ section = "about", onGoToBrowse }) {
  const hero = HERO_CONTENT[section] || HERO_CONTENT.about;

  const pageRef = useRef(null);

  const [copied, setCopied] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [topic, setTopic] = useState(CONTACT_TOPICS[0]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const ctx = gsap.context(() => {
      const intro = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      intro
        .fromTo(
          ".hero-eyebrow",
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.6 },
        )
        .fromTo(
          ".hero-title",
          { opacity: 0, y: 35 },
          { opacity: 1, y: 0, duration: 0.85 },
          "-=0.35",
        )
        .fromTo(
          ".hero-description",
          { opacity: 0, y: 22 },
          { opacity: 1, y: 0, duration: 0.7 },
          "-=0.5",
        )
        .fromTo(
          ".hero-actions",
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.6 },
          "-=0.4",
        )
        .fromTo(
          ".hero-image",
          { opacity: 0, scale: 0.94, x: 25 },
          { opacity: 1, scale: 1, x: 0, duration: 1 },
          "-=0.75",
        );

      gsap.to(".about-float", {
        y: -7,
        duration: 3.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.5,
      });

      gsap.utils.toArray(".scroll-reveal").forEach((element) => {
        gsap.fromTo(
          element,
          { opacity: 0, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true,
            },
          },
        );
      });

      gsap.utils.toArray(".stagger-group").forEach((group) => {
        const cards = group.querySelectorAll(".stagger-card");

        gsap.fromTo(
          cards,
          { opacity: 0, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.13,
            ease: "power3.out",
            scrollTrigger: {
              trigger: group,
              start: "top 85%",
              once: true,
            },
          },
        );
      });

      gsap.to(".decorative-orb", {
        y: -14,
        duration: 3,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.5,
      });
    }, pageRef);

    return () => ctx.revert();
  }, [section]);

  function handleCopyEmail() {
    if (!navigator.clipboard?.writeText) {
      window.location.href = `mailto:${CONTACT_EMAIL}`;
      return;
    }

    navigator.clipboard
      .writeText(CONTACT_EMAIL)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        window.location.href = `mailto:${CONTACT_EMAIL}`;
      });
  }

  function handleSendMessage(e) {
    e.preventDefault();

    const subject = encodeURIComponent(`[KinKit] ${topic}`);
    const bodyText = `Hi Sutanjoy,

${message.trim()}

— ${senderName.trim() || "A KinKit neighbour"}`;

    const body = encodeURIComponent(bodyText);

    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <div
      ref={pageRef}
      className="w-full overflow-hidden bg-[#FAF8F4] animate-page-enter"
    >
      <section className="relative w-full overflow-hidden border-b border-[#E2DDD3] bg-[#F2EFE9]">
        <div className="decorative-orb pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#D9B7A5]/20 blur-3xl" />
        <div className="decorative-orb pointer-events-none absolute -bottom-32 left-[35%] h-72 w-72 rounded-full bg-[#A6B5A5]/20 blur-3xl" />

        <div className="relative w-full px-6 py-14 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="hero-eyebrow inline-flex items-center gap-2 rounded-full border border-[#D9CFC1] bg-white/50 px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-[#B85D3B]" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A5945]">
                  {hero.eyebrow}
                </p>
              </div>

              <h1 className="hero-title mt-6 max-w-3xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-[#1B2A22] sm:text-5xl lg:text-7xl">
                {hero.titleStart}{" "}
                <span className="font-normal italic text-[#B85D3B]">
                  {hero.titleAccent}
                </span>
              </h1>

              <p className="hero-description mt-6 max-w-2xl text-sm leading-8 text-[#635F56] sm:text-base">
                {hero.description}
              </p>

              <div className="hero-actions mt-8 flex flex-wrap items-center gap-5">
                {section === "contact" ? (
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=Hello%20from%20KinKit`}
                    className="group inline-flex items-center gap-3 rounded-full bg-[#1B2A22] px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] transition-all duration-300 hover:-translate-y-1 hover:bg-[#B85D3B] hover:shadow-lg"
                  >
                    <FiMail className="h-4 w-4" />
                    Email me
                    <FiArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onGoToBrowse}
                    className="group inline-flex items-center gap-3 rounded-full bg-[#1B2A22] px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] transition-all duration-300 hover:-translate-y-1 hover:bg-[#B85D3B] hover:shadow-lg"
                  >
                    Explore the catalog
                    <FiArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </button>
                )}

                <span className="inline-flex items-center gap-2 text-xs text-[#6B675E]">
                  <FiShield className="h-4 w-4 text-[#5B7062]" />
                  {hero.badge}
                </span>
              </div>
            </div>

            <HeroMediaPattern section={section} hero={hero} />
          </div>
        </div>
      </section>

      {section === "about" && (
        <>
          <section className="relative px-6 py-16 sm:px-10 lg:px-16 lg:py-24 xl:px-20">
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
              <div className="scroll-reveal lg:col-span-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                  The idea behind KinKit
                </p>
                <h2 className="mt-4 font-serif text-3xl font-medium leading-tight text-[#1B2A22] sm:text-4xl lg:text-5xl">
                  What if the things we own could help more people?
                </h2>
              </div>

              <div className="scroll-reveal space-y-5 lg:col-span-7">
                <p className="text-sm leading-8 text-[#635F56] sm:text-base">
                  Think about the drill you used once, the ladder sitting in
                  your garage, or the book you finished months ago. These things
                  still have value, but most of the time they simply sit unused.
                </p>
                <p className="text-sm leading-8 text-[#635F56] sm:text-base">
                  Informal sharing in group chats can get messy. Messages get
                  buried, multiple people ask for the same item, and arranging a
                  handoff is not always straightforward. KinKit brings those
                  exchanges into one organised local space.
                </p>
                <p className="text-sm leading-8 text-[#635F56] sm:text-base">
                  With item listings, borrowing requests, availability
                  management, and privacy-focused access controls, KinKit aims
                  to make borrowing from a neighbour feel simple and dependable.
                </p>

                <div className="mt-7 border-l-2 border-[#B85D3B] py-2 pl-5">
                  <p className="font-serif text-xl italic leading-relaxed text-[#1B2A22] sm:text-2xl">
                    "Own less of what you rarely use. Share more of what you
                    already have."
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-[#F2EFE9] px-6 py-16 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
            <div className="scroll-reveal mx-auto max-w-3xl text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                A simpler way to share
              </p>
              <h2 className="mt-3 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl">
                How KinKit works
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#635F56]">
                From listing an item to returning it, the experience is designed
                around a few simple steps.
              </p>
            </div>

            <div className="stagger-group mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
              {HOW_IT_WORKS.map(({ Icon, number, title, text }) => (
                <div
                  key={number}
                  className="stagger-card group relative overflow-hidden rounded-3xl border border-[#E0D9CE] bg-[#FAF8F4] p-7 transition-all duration-300 hover:-translate-y-2 hover:border-[#B85D3B]/40 hover:shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAE3D9] text-[#B85D3B] transition-colors duration-300 group-hover:bg-[#1B2A22] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-serif text-3xl text-[#D8CEC0]">
                      {number}
                    </span>
                  </div>

                  <h3 className="mt-7 font-serif text-xl font-medium text-[#1B2A22]">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-[#706A60]">
                    {text}
                  </p>

                  <div className="absolute -bottom-10 -right-10 h-28 w-28 rounded-full bg-[#B85D3B]/5 transition-transform duration-500 group-hover:scale-150" />
                </div>
              ))}
            </div>
          </section>

          <section className="px-6 py-16 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
            <div className="scroll-reveal mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                  What matters to us
                </p>
                <h2 className="mt-3 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl">
                  More than just borrowing.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-7 text-[#706A60]">
                The platform is built around the idea that useful things and
                trusted local connections should be easier to access.
              </p>
            </div>

            <div className="stagger-group grid grid-cols-1 gap-4 md:grid-cols-3">
              {VALUES.map(({ Icon, title, text }) => (
                <div
                  key={title}
                  className="stagger-card flex gap-4 rounded-2xl border border-[#E2DDD3] p-6 transition-all duration-300 hover:border-[#B85D3B]/50 hover:bg-white hover:shadow-md"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0E8DE] text-[#B85D3B]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-medium text-[#1B2A22]">
                      {title}
                    </h3>
                    <p className="mt-2 text-xs leading-6 text-[#706A60]">
                      {text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="px-6 pb-16 sm:px-10 lg:px-16 lg:pb-24 xl:px-20">
            <div className="scroll-reveal relative overflow-hidden rounded-[2rem] bg-[#1B2A22] p-8 text-[#FAF8F4] sm:p-12 lg:p-14">
              <div className="decorative-orb absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#B85D3B]/20 blur-3xl" />

              <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <KinKitLogo variant="light" className="h-12 w-12 shadow-sm" />

                  <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8C4B5]">
                    A project built with purpose
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-medium sm:text-4xl">
                    Crafted by Sutanjoy Bhattacharjee.
                  </h2>
                  <p className="mt-5 max-w-2xl text-sm leading-8 text-[#C9C4B8]">
                    KinKit is built with React, Tailwind CSS, GSAP, and
                    Supabase. Its foundation uses PostgreSQL, Supabase Auth,
                    Storage, and Row Level Security to support a more organised
                    and privacy-conscious sharing experience.
                  </p>
                </div>

                <div className="lg:col-span-4 lg:border-l lg:border-white/15 lg:pl-10">
                  <p className="text-xs uppercase tracking-widest text-[#AEB8AF]">
                    Based in
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-[#E8C4B5]">
                    <FiMapPin className="h-4 w-4" />
                    <span className="text-sm">Assam, India</span>
                  </div>
                  <div className="mt-8 border-t border-white/15 pt-6">
                    <p className="text-xs leading-6 text-[#C9C4B8]">
                      Designed to bring the neighbourhood a little closer, one
                      shared item at a time.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {section === "guidelines" && (
        <>
          <section className="px-6 py-16 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
            <div className="scroll-reveal mx-auto max-w-3xl text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                The foundation of sharing
              </p>
              <h2 className="mt-4 font-serif text-3xl font-medium leading-tight text-[#1B2A22] sm:text-4xl lg:text-5xl">
                Good sharing starts with good habits.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-sm leading-8 text-[#706A60]">
                Every item belongs to someone. Every request involves another
                person. A little consideration makes the experience better for
                everyone.
              </p>
            </div>

            <div className="stagger-group mt-14 grid grid-cols-1 gap-5 md:grid-cols-2">
              {GUIDELINES.map(({ Icon, number, title, text, detail }) => (
                <article
                  key={number}
                  className="stagger-card group relative overflow-hidden rounded-3xl border border-[#E2DDD3] bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#B85D3B]/40 hover:shadow-xl sm:p-9"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EFE9] text-[#B85D3B] transition-all duration-300 group-hover:bg-[#1B2A22] group-hover:text-[#FAF8F4]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-serif text-4xl text-[#E5DED3] transition-colors duration-300 group-hover:text-[#D7B5A4]">
                      {number}
                    </span>
                  </div>

                  <h3 className="mt-7 font-serif text-2xl font-medium text-[#1B2A22]">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-[#706A60]">
                    {text}
                  </p>

                  <div className="mt-7 flex items-center gap-2 border-t border-[#EEE9E1] pt-5 text-xs font-medium text-[#9A5C43]">
                    <FiCheckCircle className="h-4 w-4" />
                    {detail}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-[#F2EFE9] px-6 py-16 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
            <div className="scroll-reveal grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                  Our shared responsibility
                </p>
                <h2 className="mt-4 max-w-2xl font-serif text-3xl font-medium leading-tight text-[#1B2A22] sm:text-4xl">
                  Trust is not a feature. It&apos;s something we build together.
                </h2>
                <p className="mt-5 max-w-2xl text-sm leading-8 text-[#706A60]">
                  KinKit provides tools to organise sharing, but a thoughtful
                  community depends on the people using it. Communicate clearly,
                  respect boundaries, and treat borrowed items as carefully as
                  your own.
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-3xl bg-[#1B2A22] p-8 text-[#FAF8F4] shadow-xl sm:p-10">
                  <FiHeart className="h-7 w-7 text-[#E8C4B5]" />
                  <p className="mt-6 font-serif text-2xl leading-snug">
                    Leave every exchange a little better than you found it.
                  </p>
                  <p className="mt-5 text-xs leading-6 text-[#C9C4B8]">
                    A simple principle for a stronger sharing community.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="px-6 py-16 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
            <div className="scroll-reveal flex flex-col justify-between gap-7 rounded-[2rem] border border-[#E2DDD3] bg-white p-8 sm:p-10 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B85D3B]">
                  Need a hand?
                </p>
                <h3 className="mt-3 font-serif text-2xl font-medium text-[#1B2A22] sm:text-3xl">
                  Something not right? Let&apos;s sort it out.
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#706A60]">
                  If an item is damaged, missing, or you have a concern about an
                  exchange, reach out directly.
                </p>
              </div>

              <a
                href={`mailto:${CONTACT_EMAIL}?subject=KinKit%20Support`}
                className="group inline-flex shrink-0 items-center justify-center gap-3 rounded-full bg-[#1B2A22] px-6 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-[#B85D3B]"
              >
                <FiMail className="h-4 w-4" />
                Contact support
                <FiArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
              </a>
            </div>
          </section>
        </>
      )}

      {section === "contact" && (
        <>
          <section className="px-6 py-14 sm:px-10 lg:px-16 lg:py-20 xl:px-20">
            <div className="scroll-reveal mb-10 max-w-2xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B]">
                Your message matters
              </p>
              <h2 className="mt-3 font-serif text-3xl font-medium text-[#1B2A22] sm:text-4xl">
                What&apos;s on your mind?
              </h2>
              <p className="mt-4 text-sm leading-7 text-[#706A60]">
                Whether it&apos;s feedback, a bug report, or an idea to improve
                KinKit, this is the place to start.
              </p>
            </div>

            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleSendMessage}
                className="scroll-reveal rounded-[2rem] border border-[#E2DDD3] bg-white p-7 shadow-sm sm:p-10 lg:col-span-7"
              >
                <div className="flex items-start gap-4 border-b border-[#EEE9E1] pb-7">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F2EFE9] text-[#B85D3B]">
                    <FiMessageSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl font-medium text-[#1B2A22]">
                      Send a quick note
                    </h3>
                    <p className="mt-1 text-xs leading-6 text-[#706A60]">
                      Fill in the details below to compose an email.
                    </p>
                  </div>
                </div>

                <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5A564E]">
                      Your name
                    </label>
                    <input
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="e.g., Rohan Das"
                      className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-3 text-sm text-[#1B2A22] outline-none transition-all duration-300 placeholder:text-[#A7A094] focus:border-[#B85D3B] focus:bg-white focus:ring-4 focus:ring-[#B85D3B]/10"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5A564E]">
                      Topic
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-3 text-sm text-[#1B2A22] outline-none transition-all duration-300 focus:border-[#B85D3B] focus:bg-white focus:ring-4 focus:ring-[#B85D3B]/10"
                    >
                      {CONTACT_TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5A564E]">
                    Your message
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell me what's on your mind..."
                    className="w-full resize-y rounded-xl border border-[#DBD5CA] bg-[#FAF8F4] px-4 py-3 text-sm leading-7 text-[#1B2A22] outline-none transition-all duration-300 placeholder:text-[#A7A094] focus:border-[#B85D3B] focus:bg-white focus:ring-4 focus:ring-[#B85D3B]/10"
                  />
                </div>

                <div className="mt-6 flex flex-col gap-4 border-t border-[#EEE9E1] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-xs text-[11px] leading-5 text-[#8A8479]">
                    <FiLock className="mr-1 inline h-3 w-3" />
                    Your message is opened in your email app. It is not stored
                    on the KinKit server.
                  </p>

                  <button
                    type="submit"
                    className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#1B2A22] px-7 py-3.5 text-sm font-semibold text-[#FAF8F4] transition-all duration-300 hover:-translate-y-1 hover:bg-[#B85D3B] hover:shadow-lg"
                  >
                    <FiSend className="h-4 w-4" />
                    Compose email
                    <FiArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </button>
                </div>
              </form>

              <aside className="space-y-6 lg:col-span-5">
                <div className="scroll-reveal relative overflow-hidden rounded-[2rem] bg-[#1B2A22] p-8 text-[#FAF8F4] sm:p-9">
                  <div className="decorative-orb absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#B85D3B]/20 blur-3xl" />

                  <div className="relative">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#E8C4B5]">
                      <FiMail className="h-5 w-5" />
                    </div>

                    <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#AEB8AF]">
                      Direct inbox
                    </p>
                    <p className="mt-3 break-all font-serif text-2xl font-medium text-white sm:text-3xl">
                      {CONTACT_EMAIL}
                    </p>

                    <p className="mt-4 text-xs leading-6 text-[#C9C4B8]">
                      Prefer reaching out directly? Copy the email address or
                      open your default mail application.
                    </p>

                    <div className="mt-7 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center gap-2 rounded-full bg-[#FAF8F4] px-5 py-3 text-xs font-semibold text-[#1B2A22] transition-all duration-300 hover:-translate-y-1 hover:bg-[#E8C4B5]"
                      >
                        {copied ? (
                          <>
                            <FiCheck className="h-4 w-4 text-[#244C34]" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <FiCopy className="h-4 w-4" />
                            Copy email
                          </>
                        )}
                      </button>

                      <a
                        href={`mailto:${CONTACT_EMAIL}?subject=Hello%20from%20KinKit`}
                        className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-xs font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
                      >
                        Open mail app
                        <FiArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>

                <div className="scroll-reveal rounded-[2rem] border border-[#E2DDD3] bg-[#F2EFE9] p-7 sm:p-8">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A5C43]">
                    Behind KinKit
                  </p>

                  <div className="mt-5 flex items-center gap-4">
                    <KinKitLogo className="h-14 w-14 shrink-0 shadow-sm" />
                    <div>
                      <h3 className="font-serif text-xl font-medium text-[#1B2A22]">
                        Sutanjoy Bhattacharjee
                      </h3>
                      <p className="mt-1 text-xs text-[#706A60]">
                        Creator &amp; developer of KinKit
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-2 border-t border-[#DED8CC] pt-5 text-xs text-[#5A564E]">
                    <FiMapPin className="h-4 w-4 text-[#B85D3B]" />
                    Assam, India
                  </div>
                </div>

                <div className="scroll-reveal rounded-[2rem] border border-[#E2DDD3] bg-white p-7">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EFE9] text-[#B85D3B]">
                      <FiCoffee className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-medium text-[#1B2A22]">
                        Just say hello.
                      </h3>
                      <p className="text-xs text-[#827B70]">
                        Ideas, feedback, or a simple greeting.
                      </p>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
