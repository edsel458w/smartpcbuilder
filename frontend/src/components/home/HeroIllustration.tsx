/**
 * Ilustrasi orisinal isi casing dari samping, bukan foto atau SKU tertentu. Garis putus-putus
 * menggambarkan komponen yang saling membatasi.
 */
export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 480 400"
      fill="none"
      aria-hidden
      className="h-auto w-full max-w-120 text-surface [&_text]:fill-current [&_text]:text-caption [&_text]:font-semibold"
    >
      {/* Casing */}
      <rect
        x="24"
        y="16"
        width="432"
        height="368"
        rx="20"
        stroke="currentColor"
        strokeOpacity=".35"
        strokeWidth="2"
      />
      <path
        d="M60 384v10h48v-10M372 384v10h48v-10"
        stroke="currentColor"
        strokeOpacity=".35"
        strokeWidth="2"
      />
      {/* Motherboard */}
      <rect
        x="48"
        y="40"
        width="272"
        height="240"
        rx="10"
        fill="currentColor"
        fillOpacity=".07"
        stroke="currentColor"
        strokeOpacity=".25"
      />
      <g fill="currentColor" fillOpacity=".3">
        <circle cx="60" cy="52" r="3" />
        <circle cx="308" cy="52" r="3" />
        <circle cx="60" cy="268" r="3" />
        <circle cx="308" cy="268" r="3" />
        <rect x="64" y="72" width="16" height="72" rx="3" />
      </g>
      {/* CPU dan cooler */}
      <circle
        cx="150"
        cy="112"
        r="52"
        stroke="currentColor"
        strokeOpacity=".3"
        strokeWidth="2"
      />
      <path
        d="M134 76v-8M150 76v-8M166 76v-8M134 156v-8M150 156v-8M166 156v-8M114 96h-8M114 112h-8M114 128h-8M194 96h-8M194 112h-8M194 128h-8"
        stroke="currentColor"
        strokeOpacity=".5"
        strokeWidth="3"
      />
      <rect
        x="114"
        y="76"
        width="72"
        height="72"
        rx="8"
        className="fill-primary"
      />
      <text x="150" y="116" textAnchor="middle" className="fill-on-primary!">
        CPU
      </text>
      {/* RAM */}
      <g fill="currentColor">
        <rect x="226" y="60" width="12" height="104" rx="3" />
        <rect x="244" y="60" width="12" height="104" rx="3" fillOpacity=".3" />
        <rect x="262" y="60" width="12" height="104" rx="3" />
        <rect x="280" y="60" width="12" height="104" rx="3" fillOpacity=".3" />
      </g>
      <text x="259" y="182" textAnchor="middle">
        RAM
      </text>
      {/* GPU */}
      <rect
        x="64"
        y="200"
        width="232"
        height="60"
        rx="8"
        className="fill-link"
      />
      <g stroke="currentColor" strokeOpacity=".7" strokeWidth="2">
        <circle cx="108" cy="230" r="20" />
        <circle cx="164" cy="230" r="20" />
        <path d="M108 214v32M92 230h32M164 214v32M148 230h32" />
      </g>
      <text x="238" y="234" textAnchor="middle">
        GPU
      </text>
      {/* Storage */}
      <rect
        x="352"
        y="56"
        width="80"
        height="56"
        rx="8"
        fill="currentColor"
        fillOpacity=".14"
      />
      <text x="392" y="88" textAnchor="middle">
        SSD
      </text>
      {/* Kipas casing */}
      <g stroke="currentColor" strokeOpacity=".35" strokeWidth="2">
        <rect x="352" y="136" width="80" height="80" rx="10" />
        <circle cx="392" cy="176" r="30" />
        <circle cx="392" cy="176" r="8" />
        <path d="M392 168c0-14 10-18 18-16M400 176c14 0 18 10 16 18M392 184c0 14-10 18-18 16M384 176c-14 0-18-10-16-18" />
      </g>
      {/* PSU */}
      <rect
        x="48"
        y="304"
        width="176"
        height="64"
        rx="8"
        fill="currentColor"
        fillOpacity=".14"
      />
      <circle
        cx="88"
        cy="336"
        r="20"
        stroke="currentColor"
        strokeOpacity=".5"
        strokeWidth="2"
      />
      <text x="164" y="340" textAnchor="middle">
        PSU
      </text>
      {/* Relasi antarkomponen */}
      <g className="stroke-primary" strokeWidth="2" strokeDasharray="5 5">
        <path d="M186 112h40" />
        <path d="M150 148v52" />
        <path d="M224 336h48v-76" />
        <path d="M292 84h60" />
      </g>
      <g className="fill-primary">
        <circle cx="226" cy="112" r="4" />
        <circle cx="150" cy="200" r="4" />
        <circle cx="272" cy="260" r="4" />
        <circle cx="352" cy="84" r="4" />
      </g>
    </svg>
  );
}
