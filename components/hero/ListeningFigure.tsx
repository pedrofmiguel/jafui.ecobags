/**
 * Hero line-art figure: someone at a laptop with headphones, nodding along.
 *
 * Drawn as inline SVG rather than an image file so the strokes inherit
 * `currentColor` (the hero is near-black, the original artwork is dark on
 * white) and so the head can be animated independently of the body.
 *
 * Animation lives in globals.css; `prefers-reduced-motion` freezes it.
 */
export function ListeningFigure({
  className = '',
  /** Must match the surrounding background — the laptop uses it to mask the
   *  arms and torso passing behind it, as in the original artwork. */
  bg = '#000000',
}: {
  className?: string
  bg?: string
}) {
  return (
    <svg
      viewBox="0 0 400 290"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ilustração de uma pessoa com auscultadores a trabalhar num portátil"
      className={`hero-figure ${className}`}
      style={{ overflow: 'visible' }}
    >
      <g
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* ── Head + headphones — pivots from the neck ── */}
        <g
          style={{
            transformBox: 'view-box',
            transformOrigin: '200px 178px',
            animation: 'head-bob 2.6s ease-in-out infinite',
          }}
        >
          {/* Headphone band, drawn behind the head */}
          <path d="M156 140 C156 101 175 82 200 82 C225 82 244 101 244 140" />

          {/* Ear cups */}
          <rect x="146" y="134" width="20" height="36" rx="9" />
          <rect x="234" y="134" width="20" height="36" rx="9" />

          {/* Face */}
          <path d="M200 92 C177 92 166 110 166 132 C166 158 181 176 200 176 C219 176 234 158 234 132 C234 110 223 92 200 92 Z" />

          {/* Hair — solid, like the reference */}
          <path
            d="M166 130 C163 100 178 84 201 84 C224 84 239 99 239 122 C239 122 236 112 231 108 C226 118 214 124 199 122 C186 120 178 126 174 134 C171 140 167 138 166 130 Z"
            fill="currentColor"
            strokeWidth={2.5}
          />

          {/* Glasses */}
          <circle cx="184" cy="136" r="13" strokeWidth={2.5} />
          <circle cx="216" cy="136" r="13" strokeWidth={2.5} />
          <path d="M197 136 Q200 133 203 136" strokeWidth={2.5} />
          <path d="M171 134 L166 133" strokeWidth={2.5} />
          <path d="M229 134 L234 133" strokeWidth={2.5} />

          {/* Content, closed eyes */}
          <path d="M178 136 Q184 141 190 136" strokeWidth={2.5} />
          <path d="M210 136 Q216 141 222 136" strokeWidth={2.5} />

          {/* Brows */}
          <path d="M176 118 Q184 114 192 117" strokeWidth={2.5} />
          <path d="M208 117 Q216 114 224 118" strokeWidth={2.5} />

          {/* Nose + smile */}
          <path d="M200 143 L200 151 Q200 154 204 154" strokeWidth={2.5} />
          <path d="M191 161 Q200 167 209 161" strokeWidth={2.5} />
        </g>

        {/* ── Shoulders and arms — follow the head, but barely ── */}
        <g
          style={{
            transformBox: 'view-box',
            transformOrigin: '200px 270px',
            animation: 'body-sway 2.6s ease-in-out infinite',
          }}
        >
          {/* Neck */}
          <path d="M186 172 L186 186" />
          <path d="M214 172 L214 186" />
          {/* Collar */}
          <path d="M182 186 Q200 200 218 186" />

          {/* Torso + shoulders */}
          <path d="M104 268 C104 224 128 196 168 186" />
          <path d="M296 268 C296 224 272 196 232 186" />

          {/* Forearms reaching to the keyboard */}
          <path d="M112 262 C126 250 140 244 152 242" />
          <path d="M288 262 C274 250 260 244 248 242" />
        </g>

        {/* ── Laptop and desk — static, or the illusion breaks ── */}
        <path
          d="M134 266 L145 202 Q146 196 152 196 L248 196 Q254 196 255 202 L266 266 Z"
          fill={bg}
        />
        <path d="M40 268 L360 268" />
      </g>

      {/* ── Music notes ── */}
      <g stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
        <g style={{ animation: 'note-float 3.2s ease-out infinite' }}>
          <path d="M262 132 L262 108 L276 104 L276 128" fill="none" />
          <ellipse cx="258" cy="133" rx="5" ry="4" fill="currentColor" stroke="none" />
          <ellipse cx="272" cy="129" rx="5" ry="4" fill="currentColor" stroke="none" />
        </g>
      </g>
      <g stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
        <g style={{ animation: 'note-float 3.2s ease-out 1.6s infinite' }}>
          <path d="M124 124 L124 104" fill="none" />
          <ellipse cx="120" cy="125" rx="5" ry="4" fill="currentColor" stroke="none" />
          <path d="M124 104 Q132 106 134 112" fill="none" />
        </g>
      </g>
    </svg>
  )
}
