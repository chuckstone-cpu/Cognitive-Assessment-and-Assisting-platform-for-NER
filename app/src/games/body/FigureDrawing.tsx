// The body figure for game 2 (01_BUILD_SPEC section 8, game 2), converted from the spec's SVG by a script
// (only attribute names changed to their React spelling). Do not redraw it.
// The figure faces the player, so the figure's own right side is on the viewer's left (small x).

export const FIGURE_VIEWBOX = { width: 300, height: 520 };

export function FigureDrawing() {
  return (
    <>
      <g stroke="#1E1A17" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {/* legs */}
        <rect x="108" y="250" width="38" height="225" rx="16" fill="#F3EDE0"/>
        <rect x="154" y="250" width="38" height="225" rx="16" fill="#F3EDE0"/>
        {/* feet */}
        <ellipse cx="122" cy="488" rx="26" ry="13" fill="#C9A37C"/>
        <ellipse cx="178" cy="488" rx="26" ry="13" fill="#C9A37C"/>
        {/* arms */}
        <path d="M104 120 L80 195 L66 262" fill="none" strokeWidth="26" stroke="#1E1A17"/>
        <path d="M104 120 L80 195 L66 262" fill="none" strokeWidth="20" stroke="#FBF7EF"/>
        <path d="M196 120 L220 195 L234 262" fill="none" strokeWidth="26" stroke="#1E1A17"/>
        <path d="M196 120 L220 195 L234 262" fill="none" strokeWidth="20" stroke="#FBF7EF"/>
        {/* hands */}
        <circle cx="64" cy="272" r="15" fill="#C9A37C"/>
        <circle cx="236" cy="272" r="15" fill="#C9A37C"/>
        {/* torso (white kurta) */}
        <rect x="100" y="104" width="100" height="160" rx="22" fill="#FBF7EF"/>
        {/* gamosa over the shoulders */}
        <path d="M112 106 L124 210 L140 210 L134 106 Z" fill="#FFFFFF"/>
        <path d="M188 106 L176 210 L160 210 L166 106 Z" fill="#FFFFFF"/>
        <rect x="124" y="196" width="16" height="12" fill="#B3191F" stroke="none"/>
        <rect x="160" y="196" width="16" height="12" fill="#B3191F" stroke="none"/>
        {/* neck and head */}
        <rect x="138" y="88" width="24" height="22" fill="#C9A37C"/>
        <circle cx="150" cy="58" r="38" fill="#C9A37C"/>
        {/* ears */}
        <ellipse cx="111" cy="60" rx="7" ry="11" fill="#C9A37C"/>
        <ellipse cx="189" cy="60" rx="7" ry="11" fill="#C9A37C"/>
        {/* hair */}
        <path d="M114 48 Q150 4 186 48 Q150 30 114 48 Z" fill="#8E8A86"/>
      </g>
      {/* face: shows the figure is facing the player */}
      <circle cx="136" cy="56" r="4.5" fill="#1E1A17"/>
      <circle cx="164" cy="56" r="4.5" fill="#1E1A17"/>
      <path d="M138 74 Q150 84 162 74" fill="none" stroke="#1E1A17" strokeWidth="3" strokeLinecap="round"/>
    </>
  );
}
