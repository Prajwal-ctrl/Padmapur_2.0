import type { Metadata } from "next";
import manifest from "../../public/cinematic/godavari-v2/manifest.json";
import CinematicSequence from "../components/cinematic/CinematicSequence";

export const metadata: Metadata = {
  title: "From the Godavari to your home — Padmapur",
  robots: { index: false, follow: false },
};

export default function Preview() {
  return (
    <>
      <CinematicSequence manifest={manifest} base="/cinematic/godavari-v2" />
      <a href="/#editions" className="film-exit">Explore editions ↗</a>
    </>
  );
}
