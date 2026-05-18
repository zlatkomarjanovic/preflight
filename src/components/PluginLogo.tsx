interface PluginLogoProps {
  size?: number
  className?: string
}

/** Preflight mark — P with pass badge (matches plugin icon.svg). */
export function PluginLogo({ size = 18, className }: PluginLogoProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 30 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect width="30" height="30" rx="7" fill="url(#pf-logo-bg)" />
      <path
        fill="#fff"
        d="M9.5 8h6.8c3.1 0 5.2 1.9 5.2 4.7 0 2.3-1.4 3.9-3.5 4.5l4.5 5.3h-3.6l-3.8-4.5H12.5V22H9.5V8zm3 3v4.2h3.5c1.5 0 2.4-.8 2.4-2.1s-.9-2.1-2.4-2.1H12.5z"
      />
      <circle cx="22" cy="21" r="5.5" fill="#22C55E" />
      <path
        d="M20.2 21l1.1 1.1 2.5-2.6"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient
          id="pf-logo-bg"
          x1="4"
          y1="3"
          x2="26"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
      </defs>
    </svg>
  )
}
