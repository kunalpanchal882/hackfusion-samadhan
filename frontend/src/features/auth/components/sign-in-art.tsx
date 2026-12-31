/** A verified message, shared by the phone and staff sign-in screens. */
export function SignInArt() {
  return (
    <svg viewBox="0 0 120 90" aria-hidden="true" className="float-end ms-3 w-20 sm:w-24">
      <ellipse cx="58" cy="81" rx="46" ry="4" className="fill-primary/10" />
      <circle cx="58" cy="42" r="40" className="fill-brand-tint" />
      <path d="M15 38 54 9l39 29v36H15Z" className="fill-link" />
      <rect x="26" y="18" width="56" height="48" rx="5" className="fill-card" />
      <path d="M37 30h34M37 38h21" className="stroke-brand" strokeWidth="4" strokeLinecap="round" />
      <path d="M15 38 54 60 93 38v32q0 6-6 6H21q-6 0-6-6Z" className="fill-brand" />
      <path d="M16 73 49 54q5-3 10 0l33 19q-2 3-5 3H21q-4 0-5-3" className="fill-primary" />
      <path d="m91 33 18 7v12q0 17-18 26-18-9-18-26V40Z" className="fill-link stroke-card" strokeWidth="3" />
      <path d="m83 54 6 6 11-13" className="fill-none stroke-primary-foreground" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
