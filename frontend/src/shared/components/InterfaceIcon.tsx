const paths = {
  reset: "M3 4v6h6M3.5 10a9 9 0 1 1 .6 6",
  shield: "M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6L12 2ZM8 12l3 3 5-6",
  next: "m9 6 6 6-6 6",
  check: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 12l3 3 7-7",
  lock: "M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3M12 14v3",
  unlock: "M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0M12 14v3",
  example: "M8 3h8M10 3v6L4 20q-.5 1 1 1h14q1.5 0 1-1L14 9V3M8 13h8",
};

export function InterfaceIcon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
