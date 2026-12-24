import { CardDescription } from "@/components/ui/card";

export function EmptyArt({ text }: { text: string }) {
  return (
    <figure className="flex flex-col items-center gap-3 py-4 text-center">
      <svg width="180" height="116" viewBox="0 0 180 116" aria-hidden="true"
        className="max-w-full text-primary" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="90" cy="60" rx="77" ry="47" fill="currentColor" fillOpacity=".07" stroke="none" />
        <path d="M31 37h8m-4-4v8m102 29h10m-5-5v10M42 94h96" opacity=".55" />
        <g transform="rotate(-10 90 60)" opacity=".5">
          <rect x="57" y="22" width="57" height="68" rx="8" fill="var(--card)" />
        </g>
        <rect x="64" y="23" width="58" height="71" rx="8" fill="var(--card)" />
        <rect x="81" y="17" width="24" height="12" rx="5" fill="var(--card)" />
        <path d="M76 46h34M76 58h24M76 70h14" opacity=".55" strokeWidth="3" />
        <circle cx="118" cy="82" r="15" fill="var(--card)" />
        <path d="M112 82h12m-6-6v12" strokeWidth="3" />
      </svg>
      <figcaption className="max-w-sm text-balance"><CardDescription>{text}</CardDescription></figcaption>
    </figure>
  );
}
