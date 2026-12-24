// Paths follow the original JPEG pixels. Only the horizontal framing changes
// between the supplied landscape, portrait and two-sided pouch compositions.
function frame(width: number, height: number, centre: number, outline: string) {
  const crop = Math.min(width, height * .8);
  const offset = centre - crop / 2;
  return {
    outline,
    transform: `scale(${1 / crop} ${1 / height}) translate(${-offset} 0)`,
    position: width === crop ? "50%" : offset / (width - crop) * 100 + "%",
    ratio: crop / height,
  };
}

export const pouchBack = frame(1536, 1024, 1096,
  "M857 131 Q1104 153 1339 132 L1336 187 Q1287 389 1290 549 Q1297 738 1338 928 Q1090 920 846 929 Q896 707 899 534 Q899 378 857 179Z");

export const packaging = [
  {
    id: "Silver", name: "Silver Can", img: "silver-can.jpg", model: null, size: "500 ml",
    copy: "A silver ring catches the light above a black ink drawing of the river steps.",
    detail: "The river in black ink.",
    note: "पहाटे नदी चांदीसारखी चमकत होती.",
    translation: "At dawn the river shone like silver.",
    ...frame(1536, 1024, 770,
      "M581 51 C580 7 956 7 957 50 L956 68 L951 74 Q951 82 974 118 Q991 144 990 180 L989 887 Q980 963 946 964 L913 968 Q883 963 873 969 Q851 981 830 974 Q810 961 785 970 L743 969 Q711 981 677 973 Q663 962 638 969 Q610 970 587 958 Q560 952 551 887 L550 165 Q551 141 566 114 Q592 81 585 68 L581 66Z"),
  },
  {
    id: "Green", name: "River Green", img: "river-green.jpg", model: null, size: "250 ml",
    copy: "The green of the trees along the ghats returns in the lotus seal and the flowing lines below the steps.",
    detail: "A green wave beneath the steps.",
    note: "आई, ते झाड आठवतंय का गं?",
    translation: "Aai, do you remember that tree?",
    ...frame(1536, 1024, 799,
      "M682 53 Q682 26 824 26 Q910 27 916 49 L920 129 L906 136 L906 144 Q935 156 903 165 L905 189 Q965 244 975 298 L974 832 Q988 891 956 932 Q945 946 919 944 L868 950 L799 947 L751 950 L673 943 Q622 937 619 854 L622 825 L623 310 Q625 255 695 189 L697 166 Q661 155 693 144 L693 136 L679 129Z"),
  },
  {
    id: "Gold", name: "Lotus Gold", img: "lotus-gold.jpg", model: null, size: "250 ml",
    copy: "A small lotus sits on the ridged gold cap. A second one opens above the temple spire.",
    detail: "A temple in the morning light.",
    note: "ऊन आधी कळसावर पडलं.",
    translation: "Sunlight touched the spire first.",
    ...frame(1024, 1536, 512,
      "M360 113 Q366 72 566 67 Q675 74 680 116 L684 214 L662 230 L662 239 Q719 255 662 268 L661 300 Q747 374 763 462 L761 1232 Q788 1388 712 1391 L650 1397 L585 1400 L525 1396 L472 1401 L402 1398 L337 1390 Q278 1382 279 1257 L284 1225 L282 469 Q283 391 380 306 L381 270 Q328 256 380 239 L380 228 L357 213Z"),
  },
  {
    id: "Pouch", name: "Lotus Pouch", img: "lotus-pouch.jpg", model: null, size: "100 ml",
    copy: "A saffron flag rises over the steps. A fine gold wave runs from one side of the pouch to the other.",
    detail: "A ribbon of gold on the water.",
    note: "एवढ्याशा जागेत अख्खा घाट मावला.",
    translation: "The whole ghat fits in this little space.",
    ...frame(1536, 1024, 509,
      "M212 129 Q524 146 803 128 L801 181 Q755 428 758 620 Q755 749 803 944 Q618 940 540 947 Q388 939 204 944 C222 821 265 731 264 616 Q263 413 214 184Z"),
  },
] as const;

export type PhotoEdition = typeof packaging[number];
