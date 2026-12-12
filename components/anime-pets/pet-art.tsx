import type { AnimePetId, AnimePetState } from "@/src/lib/anime-pets/contracts";

type PetArtProps = {
  id: AnimePetId;
  state: AnimePetState;
};

export function AnimePetArt({ id, state }: PetArtProps) {
  const className = `anime-pet-art anime-pet-art-${id} anime-pet-art-state-${state.toLowerCase()}`;

  if (id === "kira") {
    return (
      <svg className={className} viewBox="0 0 112 112" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="kira-hair" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#8bd7ff" />
            <stop offset="1" stopColor="#7267df" />
          </linearGradient>
          <linearGradient id="kira-jacket" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#f3f7ff" />
            <stop offset="1" stopColor="#a7c7ef" />
          </linearGradient>
        </defs>
        <g className="anime-pet-art-body">
          <path d="M23 86c1-15 11-25 25-27 13-2 28 4 33 27H23Z" fill="url(#kira-jacket)" stroke="#18243c" strokeWidth="3" />
          <path d="M39 64 47 77l9-13 8 28H33l6-28Z" fill="#5965ae" opacity=".9" />
          <path d="m44 87-4 15M65 87l5 15" stroke="#18243c" strokeLinecap="round" strokeWidth="5" />
          <path d="M38 99h12M66 99h12" stroke="#f2f7ff" strokeLinecap="round" strokeWidth="5" />
          <path d="M36 39c0-17 10-27 24-27 15 0 24 11 22 28-2 14-11 22-24 22-13 0-22-8-22-23Z" fill="#ffd8c4" stroke="#18243c" strokeWidth="3" />
          <path d="M35 39c-4-16 4-31 21-34 16-2 30 8 30 25-7-7-14-10-22-9-10 1-15 8-29 18Z" fill="url(#kira-hair)" stroke="#18243c" strokeWidth="3" />
          <path d="M39 28c-5 10-6 24 1 33M76 28c6 9 5 22-2 31" fill="none" stroke="#7267df" strokeLinecap="round" strokeWidth="7" />
          <path d="M43 39h13M62 39h13" stroke="#18243c" strokeLinecap="round" strokeWidth="4" />
          <circle cx="50" cy="39" r="3" fill="#18243c" /><circle cx="68" cy="39" r="3" fill="#18243c" />
          <path d="M55 51c3 3 7 3 10 0" fill="none" stroke="#c46b84" strokeLinecap="round" strokeWidth="2.5" />
          <path d="m84 18 9-6-2 11 8 6-10 1-5 9-2-11-8-4 9-2Z" fill="#f8d76a" stroke="#18243c" strokeWidth="2" />
          <path d="m77 72 12-6 4 8-12 7Z" fill="#293b65" stroke="#18243c" strokeWidth="2" />
          <circle cx="87" cy="71" r="2" fill="#8bd7ff" />
        </g>
      </svg>
    );
  }

  if (id === "byte") {
    return (
      <svg className={className} viewBox="0 0 112 112" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="byte-body" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#ded7ff" />
            <stop offset="1" stopColor="#7668cf" />
          </linearGradient>
        </defs>
        <g className="anime-pet-art-body">
          <path d="m24 42 6-24 17 15M88 42 82 18 65 33" fill="#9d91ed" stroke="#20213e" strokeLinejoin="round" strokeWidth="4" />
          <path d="M26 48c0-16 12-27 30-27s30 11 30 27v30c0 10-12 18-30 18S26 88 26 78V48Z" fill="url(#byte-body)" stroke="#20213e" strokeWidth="4" />
          <rect x="35" y="39" width="42" height="25" rx="10" fill="#10182c" stroke="#d9f7ff" strokeWidth="2" />
          <circle cx="48" cy="51" r="4" fill="#75f5d0" /><circle cx="64" cy="51" r="4" fill="#75f5d0" />
          <path d="M46 58c5 4 12 4 18 0" fill="none" stroke="#75f5d0" strokeLinecap="round" strokeWidth="2" />
          <path d="M23 75h-9M89 75h9M44 97l-4 8M68 97l4 8" stroke="#20213e" strokeLinecap="round" strokeWidth="5" />
          <rect x="42" y="70" width="28" height="14" rx="7" fill="#f5d36d" stroke="#20213e" strokeWidth="2" />
          <circle cx="50" cy="77" r="2" fill="#20213e" /><circle cx="62" cy="77" r="2" fill="#20213e" />
          <path d="M87 26h10M92 21v10" stroke="#75f5d0" strokeLinecap="round" strokeWidth="3" />
        </g>
      </svg>
    );
  }

  return (
    <svg className={className} viewBox="0 0 112 112" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="mochi-fur" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe0ec" />
          <stop offset="1" stopColor="#e875ae" />
        </linearGradient>
        <linearGradient id="mochi-dress" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#5b4db3" />
        </linearGradient>
      </defs>
      <g className="anime-pet-art-body">
        <path d="m33 38-8-21 20 12M79 38l8-21-20 12" fill="url(#mochi-fur)" stroke="#43213a" strokeLinejoin="round" strokeWidth="4" />
        <path d="M25 49c0-17 12-29 31-29s31 12 31 29v24c0 16-13 27-31 27S25 89 25 73V49Z" fill="url(#mochi-fur)" stroke="#43213a" strokeWidth="4" />
        <path d="M30 47c3-19 15-28 28-28 16 0 27 11 29 28-10-8-18-11-29-9-9 2-17 5-28 9Z" fill="#f4a9ca" stroke="#43213a" strokeWidth="3" />
        <circle cx="44" cy="56" r="5" fill="#43213a" /><circle cx="68" cy="56" r="5" fill="#43213a" />
        <circle cx="42" cy="54" r="1.8" fill="#fff" /><circle cx="66" cy="54" r="1.8" fill="#fff" />
        <path d="M50 69c4 4 9 4 13 0" fill="none" stroke="#a73f70" strokeLinecap="round" strokeWidth="3" />
        <path d="M37 76c7 7 28 8 38 0l9 23H28l9-23Z" fill="url(#mochi-dress)" stroke="#43213a" strokeWidth="3" />
        <path d="M32 97h14M66 97h14" stroke="#43213a" strokeLinecap="round" strokeWidth="5" />
        <path d="m19 52-9-5M93 52l9-5" stroke="#f5d36d" strokeLinecap="round" strokeWidth="4" />
        <path d="m39 22-5-8M73 22l5-8" stroke="#fff3a8" strokeLinecap="round" strokeWidth="4" />
      </g>
    </svg>
  );
}
