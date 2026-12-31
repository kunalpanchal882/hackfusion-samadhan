/** Decorative district skyline, drawn with the current theme's colours. */
export function CivicSkyline({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 300 80" aria-hidden="true" className={className}>
      <circle cx="194" cy="33" r="28" className="fill-card" opacity=".8" />
      <path d="M4 73Q40 36 90 55T195 46Q239 20 296 73Z" className="fill-brand/15" />
      <path d="M40 71V46h16v-9h13v34h10V27h18v44h108V32h17v39h8V44h22v27" className="fill-brand/30" />
      <path d="M65 17q6-1 9 4 2-6 8-7m142 1q4-3 9 2 2-5 7-6" className="fill-none stroke-link" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M150 27V3" className="stroke-link" strokeWidth="2" />
      <path d="M151 4q8-4 17 0v9q-9-4-17 0Z" className="fill-brand" />
      <path d="M99 72V43h102v29" className="fill-primary" />
      <path d="M94 44v-6h112v6" className="fill-brand" />
      {[105, 116, 180, 191].map((x) => (
        <path key={x} d={`M${x} 52v13`} className="stroke-brand-tint" strokeWidth="5" />
      ))}
      <path d="M125 72V38h50v34" className="fill-card" />
      <path d="M118 41v-5l32-18 32 18v5Z" className="fill-link" />
      <circle cx="150" cy="31" r="4" className="fill-brand-tint" />
      <path d="M135 44v24m10 0V44m10 0v24m10 0V44" className="stroke-brand" strokeWidth="5" />
      <path d="M121 68h58v5h-58Z" className="fill-link" />
      {[31, 73, 220, 264].map((x, i) => (
        <g key={x} transform={`translate(${x} 72) scale(${i % 2 ? 1 : 0.75})`}>
          <path d="M0-5C-22-5-10-40 0-40S22-5 0-5" className="fill-brand" />
          <path d="M0 0v-25m0 11-6-6" className="stroke-link" strokeWidth="2" />
        </g>
      ))}
      <path d="M12 73H288" className="stroke-link/50" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
