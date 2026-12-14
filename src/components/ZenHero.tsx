/** 今日页最上面的拼贴画：雾山照片、澈字印章、莲花，右边纸条竖写今日一句。全是手画的 SVG，没有用别人的图。 */
export function ZenHero({ lines, author, label }: { lines: string[]; author: string; label: string }) {
  return (
    <div className="zen-hero" aria-label={label} role="img">
      <svg viewBox="0 0 400 460" aria-hidden="true">
        <defs>
          <linearGradient id="zh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3E0DA" /><stop offset=".55" stopColor="#B0ABA3" /><stop offset="1" stopColor="#8D8B84" /></linearGradient>
          <linearGradient id="zh-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F5F5F4" stopOpacity="0" /><stop offset=".6" stopColor="#F5F5F4" stopOpacity=".75" /><stop offset="1" stopColor="#F5F5F4" stopOpacity="0" /></linearGradient>
          <linearGradient id="zh-pA" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#922756" /><stop offset=".55" stopColor="#C97F8C" /><stop offset="1" stopColor="#F5F5F4" /></linearGradient>
          <linearGradient id="zh-pB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#9B4562" /><stop offset="1" stopColor="#E7B4D0" /></linearGradient>
          <linearGradient id="zh-pC" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#C97F8C" /><stop offset="1" stopColor="#F5F5F4" /></linearGradient>
          <linearGradient id="zh-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#30352C" /><stop offset="1" stopColor="#191B19" /></linearGradient>
          <clipPath id="zh-photo"><path d="M14 40 L300 28 L306 300 L8 312Z" /></clipPath>
        </defs>
        <g clipPath="url(#zh-photo)">
          <rect width="400" height="340" fill="url(#zh-sky)" />
          <path d="M0 150 C40 120 70 128 100 104 C130 82 150 96 178 80 C210 62 240 90 270 78 C300 66 320 80 340 74 V340 H0Z" fill="#8D8B84" opacity=".55" />
          <path d="M0 182 C30 160 60 170 92 150 C120 134 150 150 182 136 C214 122 236 146 268 134 C296 124 320 136 340 130 V340 H0Z" fill="#636257" opacity=".7" />
          <rect y="120" width="340" height="90" fill="url(#zh-mist)" />
          <g fill="#30352C">
            <path d="M0 226 C20 210 44 216 66 204 C90 192 112 208 140 198 C170 188 196 206 226 196 C256 186 282 200 310 192 L340 188 V340 H0Z" />
            <path d="M232 196 l10 -52 l10 52z M246 200 l8 -40 l8 40z M262 198 l12 -66 l12 66z M282 196 l9 -44 l9 44z M40 214 l8 -38 l8 38z M54 216 l10 -50 l10 50z M70 210 l7 -30 l7 30z M150 200 l6 -26 l6 26z M164 198 l8 -36 l8 36z" />
          </g>
          <rect y="200" width="340" height="40" fill="url(#zh-mist)" opacity=".6" />
          <path d="M0 262 C60 248 120 262 180 252 C240 242 290 256 340 248 V340 H0Z" fill="#191B19" />
        </g>
        <path d="M14 40 L300 28 L306 300 L8 312Z" fill="none" stroke="#F5F5F4" strokeWidth="5" strokeLinejoin="round" />
        <g transform="rotate(-6 64 74)">
          <rect x="30" y="40" width="70" height="70" fill="#F5F5F4" />
          <rect x="40" y="50" width="50" height="50" fill="none" stroke="#922756" strokeWidth="3" rx="3" />
          <text x="65" y="87" textAnchor="middle" fontFamily="Noto Serif SC, Songti SC, serif" fontSize="32" fontWeight="600" fill="#922756">澈</text>
        </g>
        <path d="M0 330 C80 318 160 336 240 326 C310 318 360 330 400 324 V460 H0Z" fill="url(#zh-water)" />
        <g stroke="#636257" strokeWidth="1.2" fill="none" opacity=".7"><path d="M40 380 h60" /><path d="M262 404 h70" /><path d="M150 420 h60" /></g>
        <ellipse cx="300" cy="372" rx="76" ry="20" fill="#30352C" />
        <path d="M300 372 L376 368 M300 372 L240 360 M300 372 L330 390" stroke="#636257" strokeWidth="1.2" />
        <ellipse cx="90" cy="400" rx="58" ry="15" fill="#30352C" />
        <g transform="translate(352 336)">
          <path d="M0 0 C-2 -20 3 -40 0 -58" stroke="#636257" strokeWidth="3" fill="none" />
          <path d="M0 -54 C-13 -70 -11 -90 0 -104 C11 -90 13 -70 0 -54Z" fill="url(#zh-pA)" />
        </g>
        <g transform="translate(70 384)">
          <path d="M0 0 C2 -30 -4 -60 0 -84" stroke="#636257" strokeWidth="2.5" fill="none" />
          <path d="M0 -80 C-10 -94 -8 -110 0 -120 C8 -110 10 -94 0 -80Z" fill="url(#zh-pB)" />
        </g>
        <g transform="translate(196 352)">
          <ellipse cx="0" cy="12" rx="104" ry="12" fill="#191B19" opacity=".45" />
          <path d="M0 4 C-40 -2 -86 -2 -110 10 C-80 20 -34 18 0 4Z" fill="url(#zh-pB)" />
          <path d="M0 4 C40 -2 86 -2 110 10 C80 20 34 18 0 4Z" fill="url(#zh-pB)" />
          <path d="M0 6 C-26 -26 -64 -52 -96 -56 C-88 -20 -44 4 0 6Z" fill="url(#zh-pA)" />
          <path d="M0 6 C26 -26 64 -52 96 -56 C88 -20 44 4 0 6Z" fill="url(#zh-pA)" />
          <path d="M0 6 C-18 -36 -38 -74 -58 -92 C-30 -84 -8 -44 0 6Z" fill="url(#zh-pC)" />
          <path d="M0 6 C18 -36 38 -74 58 -92 C30 -84 8 -44 0 6Z" fill="url(#zh-pC)" />
          <path d="M0 6 C-16 -40 -16 -88 0 -112 C16 -88 16 -40 0 6Z" fill="url(#zh-pA)" />
          <path d="M0 -112 C-3 -80 -3 -30 0 6 M-58 -92 C-40 -60 -20 -24 0 6 M58 -92 C40 -60 20 -24 0 6" stroke="#922756" strokeWidth=".9" fill="none" opacity=".45" />
          <ellipse cx="0" cy="-2" rx="16" ry="7" fill="#E7B4D0" />
        </g>
        <text x="384" y="404" textAnchor="end" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic" fontWeight="600" fontSize="24" fill="#E7B4D0">good things</text>
        <text x="384" y="430" textAnchor="end" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic" fontWeight="600" fontSize="24" fill="#F5F5F4">are coming</text>
      </svg>
      <div className="zen-poem" aria-hidden="true">
        <span>{lines.map((l, i) => <span key={i}>{l}{i < lines.length - 1 && <br />}</span>)}</span>
        <small>{author}</small>
      </div>
    </div>
  )
}
