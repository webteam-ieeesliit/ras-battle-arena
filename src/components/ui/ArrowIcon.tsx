/** The right arrow used on blade buttons. */
export default function ArrowIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="btn-blade__arrow" viewBox="0 0 20 20" width={size} height={size} aria-hidden>
      <path
        d="M3 10h13M11 4.5 16.5 10 11 15.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
