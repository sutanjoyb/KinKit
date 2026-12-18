export default function KinKitLogo({
  className = "h-9 w-9",
  variant = "dark",
}) {
  const isLight = variant === "light";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="64"
        height="64"
        rx="32"
        fill={isLight ? "#FAF8F4" : "#1B2A22"}
      />
      <path
        d="M21 17V47"
        stroke={isLight ? "#1B2A22" : "#FAF8F4"}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M43 18L24.5 32.5L43 46.5"
        stroke={isLight ? "#1B2A22" : "#FAF8F4"}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="43.5" cy="18.5" r="4" fill="#B85D3B" />
    </svg>
  );
}
