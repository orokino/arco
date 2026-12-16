import type { SVGProps } from "react";

// Keep the upstream slot API, but use Arco's independent arch in every renderer surface.
export function T3Wordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 32 32" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 28V15a12 12 0 1 1 24 0v13h-5V15a7 7 0 1 0-14 0v13Z" />
      <path d="M14 28V16a2 2 0 1 1 4 0v12Z" />
    </svg>
  );
}
