import type { CSSProperties } from 'react';

type Props = {
  tone: string;
  open?: boolean;
  className?: string;
  style?: CSSProperties;
  sizeLabel?: string;
  uid?: string;
};

export default function PadmapurBottle({ tone, open = false, className = '', style, sizeLabel = '500 ml', uid = 'pad' }: Props) {
  const g = (name: string) => `${uid}-${name}`;
  return (
    <svg className={className} style={style} viewBox="0 0 300 760" role="img" aria-label="Padmapur Kumbha Jal glass bottle with temple and lotus illustration">
      <defs>
        <linearGradient id={g('glass')} x1="0" x2="1"><stop stopColor="#fff" stopOpacity=".68" /><stop offset=".18" stopColor="#f9e6bc" stopOpacity=".36" /><stop offset=".42" stopColor="#fff" stopOpacity=".62" /><stop offset=".72" stopColor="#c6a76d" stopOpacity=".18" /><stop offset="1" stopColor="#fff" stopOpacity=".66" /></linearGradient>
        <linearGradient id={g('gold')} x1="0" x2="1"><stop stopColor="#77521d" /><stop offset=".24" stopColor="#e5c77a" /><stop offset=".52" stopColor="#fff0b8" /><stop offset=".8" stopColor="#b3873a" /><stop offset="1" stopColor="#6d4b1d" /></linearGradient>
        <linearGradient id={g('label')} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#fff6dd" /><stop offset="1" stopColor="#e8d3a0" /></linearGradient>
        <radialGradient id={g('water')} cx=".5" cy=".35" r=".8"><stop stopColor="#a8c5c3" stopOpacity=".18" /><stop offset="1" stopColor="#638b91" stopOpacity=".4" /></radialGradient>
        <filter id={g('bottleShadow')} x="-40%" y="-20%" width="180%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <ellipse cx="151" cy="736" rx="102" ry="16" fill="#401f1c" opacity=".18" filter={`url(#${g('bottleShadow')})`} />
      <path d="M109 48h82v94c0 32 14 53 35 72 31 29 47 51 47 100v386c0 39-19 58-58 58H85c-39 0-58-19-58-58V314c0-49 16-71 47-100 21-19 35-40 35-72V48Z" fill={`url(#${g('glass')})`} stroke="#8e6c3f" strokeOpacity=".55" strokeWidth="2.5" />
      <path d="M36 336h228v355c0 26-13 39-42 39H78c-29 0-42-13-42-39V336Z" fill={`url(#${g('water')})`} opacity=".62" />
      <path d="M39 339c44-9 69 7 111 2 39-5 73-12 110-2" stroke="#fff" strokeOpacity=".8" strokeWidth="3" />
      <path d="M43 357v319m213-319v319" stroke="#fff" strokeOpacity=".54" strokeWidth="5" />
      <path d="M61 365v278m178-278v278" stroke="#6c4524" strokeOpacity=".15" strokeWidth="3" />
      <path d="M112 97h76m-76 9h76m-76 9h76" stroke="#987849" strokeOpacity=".32" strokeWidth="2" />
      <path d="M40 698c22 14 37 23 57 23h108c20 0 35-9 55-23" stroke={`url(#${g('gold')})`} strokeWidth="4" />
      <path d="M126 89h48v106h-48z" fill={tone} /><path d="m126 177 24 19 24-19" fill={tone} /><path d="M150 112c-12 9-12 20 0 29 12-9 12-20 0-29Zm-2 31-13-8m17 8 13-8" stroke="#f4d88b" strokeWidth="2" />
      <path d="M60 388v-15l12-9v-17l15-11v-18l21-13 42-33 42 33 21 13v18l15 11v17l12 9v15l-8 9v179l-11 17v17l-18 12v16H87v-16l-18-12v-17l-11-17V397l-8-9Z" fill={`url(#${g('label')})`} stroke={`url(#${g('gold')})`} strokeWidth="5" />
      <path d="M68 390v-13l12-9v-17l15-11v-16l22-13 33-26 33 26 22 13v16l15 11v17l12 9v13l-8 10v171l-10 16v16l-17 11v12H91v-12l-17-11v-16l-10-16V400l-8-10Z" stroke="#9a702e" strokeOpacity=".7" strokeWidth="1.3" fill="none" />
      <g fill="none" stroke="#9b7434" strokeWidth="1.25" opacity=".8"><path d="M76 573c7-9 8-19 6-31m0 15c-9-3-12-9-12-16 8 0 13 5 14 13m-8-1c-6 0-9-4-10-9" /><path d="M224 573c-7-9-8-19-6-31m0 15c9-3 12-9 12-16-8 0-13 5-14 13m8-1c6 0 9-4 10-9" /></g>
      <path d="M150 277c-14 13-18 27 0 43 18-16 14-30 0-43Zm-4 38c-12-9-20-10-27-9 6 12 14 17 27 16m8-7c12-9 20-10 27-9-6 12-14 17-27 16" fill="none" stroke="#9d7533" strokeWidth="2" />
      <text x="150" y="348" textAnchor="middle" fill="#641b25" fontFamily="'Noto Serif Devanagari',serif" fontSize="31" fontWeight="bold">पद्मपुर</text>
      <path d="M94 359h112" stroke="#b48a3f" strokeWidth="1" />
      <text x="150" y="375" textAnchor="middle" fill="#6c2027" fontFamily="Georgia,serif" fontSize="8" letterSpacing="3">P A D M A P U R</text>
      <text x="150" y="401" textAnchor="middle" fill="#4a231a" fontFamily="'Noto Serif Devanagari',serif" fontSize="17" letterSpacing="1">कुंभ जल</text>
      <path d="M93 411h114" stroke="#b48a3f" strokeWidth=".8" />
      <text x="150" y="427" textAnchor="middle" fill="#725532" fontFamily="'Noto Serif Devanagari',serif" fontSize="9">पवित्र गोदावरी का जल</text>
      <path d="M75 507c7-25 16-39 33-47 16-11 30-7 43-18 17 15 32 5 48 16 15 11 26 22 29 49-37 18-116 20-153 0Z" fill="#abc6c6" opacity=".38" />
      <path d="M82 505h137v27H82z" fill="#6ba4a2" opacity=".85" />
      <g stroke="#79532c" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M86 505v-26h24v26m-29-26h34l-17-14-17 14Zm7 0v-12h10v12" fill="#c4a46a" />
        <path d="M113 505v-43h29v43m-34-43h39l-20-18-19 18Zm9 0v-19h12v19m-10-19v-16l4-6 4 6v16" fill="#b99b66" />
        <path d="M146 505v-30h25v30m-30-30h35l-17-15-18 15Zm7 0v-14h11v14" fill="#d0a45a" />
        <path d="M174 505v-52h30v52m-35-52h40l-20-21-20 21Zm10 0v-23h13v23m-11-23v-19l4-6 4 6v19" fill="#c26d34" />
      </g>
      <g fill="#67865c"><path d="M92 478c-2-18 1-30 6-41 9 10 12 23 7 41Zm-5-29c-8-8-10-16-8-25 10 5 15 13 15 24Zm20 4c7-12 15-17 25-18-3 11-10 18-23 22Z" /><path d="M205 479c-1-15 1-26 6-36 8 9 10 20 6 36Zm-3-25c-7-7-9-14-7-21 8 4 12 11 13 20Z" /></g>
      <path d="M84 514c18-6 29 6 47 0s29 6 47 0 29 6 47 0m-141 9c18-6 29 6 47 0s29 6 47 0 29 6 47 0" fill="none" stroke="#e8d6a6" strokeWidth="2" />
      <path d="M91 533h118" stroke="#a27a3e" strokeWidth="1" />
      <text x="150" y="550" textAnchor="middle" fill="#67222a" fontFamily="'Noto Serif Devanagari',serif" fontSize="10">नाशिक · गोदावरी</text>
      <text x="150" y="572" textAnchor="middle" fill="#67222a" fontFamily="'Noto Serif Devanagari',serif" fontSize="13">सिंहस्थ कुंभ २०२७</text>
      <path d="M112 581h76" stroke="#b18a47" strokeWidth="1" />
      <path d="M125 590c-9 5-9 11 0 17 9-6 9-12 0-17Zm50 0c-9 5-9 11 0 17 9-6 9-12 0-17Z" fill="none" stroke="#9d7533" strokeWidth="1.4" />
      <text x="150" y="603" textAnchor="middle" fill="#634c30" fontFamily="'Noto Serif Devanagari',serif" fontSize="8">पर्वणी संग्रह</text>
      <path d="M78 615h144m-72-9v31" stroke="#a27a3e" strokeWidth=".8" />
      <text x="102" y="627" textAnchor="middle" fill="#634c30" fontFamily="'Noto Serif Devanagari',serif" fontSize="7">पेय योग्य</text>
      <text x="150" y="627" textAnchor="middle" fill="#4a231a" fontFamily="Georgia,serif" fontSize="13">{sizeLabel}</text>
      <text x="198" y="627" textAnchor="middle" fill="#634c30" fontFamily="'Noto Serif Devanagari',serif" fontSize="7">विशेष</text>
      <g fill="none" stroke="#b08a48" strokeWidth="1.5"><path d="M65 405c10 17 10 38 0 55m5-27c8-3 12-9 12-16-8 0-13 5-14 13m145-25c-10 17-10 38 0 55m-5-27c-8-3-12-9-12-16 8 0 13 5 14 13" /><path d="M76 650c22-8 37-8 57 2 19-10 43-10 65-2m-122 9c22-8 37-8 57 2 19-10 43-10 65-2" /></g>
      <path d="M82 666c18-6 36 6 54 0s36 6 54 0" fill="none" stroke="#54919a" strokeWidth="2" />
      <g fill="none" stroke="#b08a48" strokeWidth="1.2"><path d="M150 646c-7 6-7 11 0 17 7-6 7-11 0-17Z" /><path d="M135 659c-10-9-11-15-8-20 9 4 14 10 14 19m18 1c10-9 11-15 8-20-9 4-14 10-14 19" /></g>
      <g className={open ? 'cap cap-open' : 'cap'}><rect x="100" y="20" width="100" height="79" rx="14" fill={`url(#${g('gold')})`} stroke="#8e6529" strokeWidth="3" /><path d="M106 29v57m9-63v65m9-65v65m9-65v65m9-65v65m9-65v65m9-65v65m9-65v65m9-62v57" stroke="#815b28" strokeOpacity=".46" strokeWidth="2" /><rect x="100" y="71" width="100" height="21" fill={`url(#${g('gold')})`} opacity=".95" /><path d="M108 77h84m-84 6h84" stroke="#fff0bd" strokeOpacity=".65" strokeWidth="1" /><path d="M132 20h36v82l-18 17-18-17Z" fill={tone} stroke="#dfbd70" strokeWidth="1.4" /><text x="150" y="53" textAnchor="middle" fill="#f5d98b" fontFamily="Georgia,serif" fontSize="6" letterSpacing="1">PADMAPUR</text></g>
      <path d="M47 679h206" stroke="#fff" strokeOpacity=".45" strokeWidth="3" />
    </svg>
  );
}
