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
      <path d="M32 9L37.5 26.5L55 32L37.5 37.5L32 55L26.5 37.5L9 32L26.5 26.5L32 9Z" fill="#F1D99E" />
      <circle cx="32" cy="32" r="4" fill="#FBF6EB" />
    </svg>
  );
}
