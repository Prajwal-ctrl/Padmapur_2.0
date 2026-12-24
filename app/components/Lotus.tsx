export default function Lotus({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 48" fill="none" aria-hidden="true">
      <path d="M32 40C19 34 18 23 32 7c14 16 13 27 0 33Z" />
      <path d="M29 40C14 39 7 31 8 20c10 0 19 5 24 17M35 40c15-1 22-9 21-20-10 0-19 5-24 17M32 41v5M19 45h26" />
    </svg>
  );
}
