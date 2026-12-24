export default function BrandLogo({ className = '', size = 42 }) {
  return (
    <svg
      className={`brand-logo ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="60" rx="18" fill="#123B32" stroke="#D9B86C" strokeWidth="2" />
      <path d="M32 8L35.5 16.5L44 20L35.5 23.5L32 32L28.5 23.5L20 20L28.5 16.5L32 8Z" fill="#F1D99E" />
      <path d="M32 23L21 38H43L32 23Z" fill="#FBF6EB" />
      <path d="M32 31L17 49H47L32 31Z" fill="#FBF6EB" />
      <path d="M29 47H35V53H29V47Z" fill="#D9B86C" />
      <path d="M13 42H51V56H13V42Z" fill="#913B50" stroke="#F1D99E" strokeWidth="1.5" />
      <path d="M13 42L32 52L51 42" stroke="#F1D99E" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M32 42V56" stroke="#D9B86C" strokeWidth="3" />
      <circle cx="12" cy="18" r="1.5" fill="#F1D99E" />
      <circle cx="52" cy="30" r="1.5" fill="#F1D99E" />
      <circle cx="10" cy="33" r="1" fill="#FBF6EB" />
    </svg>
  );
}
