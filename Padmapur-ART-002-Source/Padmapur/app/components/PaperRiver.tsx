"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, MoveHorizontal, Map } from "lucide-react";

export function Binding() {
  return <div className="binding" aria-hidden="true"><span>Padmapur &nbsp; / &nbsp; Kumbha Jal</span><i>◇◇◇</i></div>;
}

export default function PaperRiver() {
  const story = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [amount, setAmount] = useState(0);
  const manual = useRef(false);
  const setFold = (n: number) => {
    manual.current = true;
    setAmount(n);
  };

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    function follow() {
      raf = 0;
      const box = story.current!.getBoundingClientRect();
      if (media.matches || box.top > innerHeight || box.bottom < 0) return;
      const length = box.height - stage.current!.offsetHeight;
      if (length <= 0 || manual.current) return;
      // Hold the drawing, then leave a still comparison before releasing the page.
      const t = Math.min(1, Math.max(0, (-box.top / length - 0.12) / .76));
      setAmount(Math.round(53 * t * t * (3 - 2 * t)));
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(follow); };
    follow();
    window.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
    };
  }, []);
  return (
    <section className="drawing" id="story" ref={story} aria-label="The river in ink">
      <div className="reel">
        <div className="paper-stage screen paper" ref={stage} data-mode={amount === 0 ? "ink" : "compare"}
          data-gold={amount>94} style={{"--veil":amount,"--cut":(100-amount)+"%"} as CSSProperties}>
          <div className="plates">
            <img loading="lazy" src="/atelier/ghats.webp" alt="The steps and spires of Nashik in blue watercolour"/>
            <img loading="lazy" src="/atelier/foil.webp" alt="The same riverfront drawn in gold on burgundy"/>
            <div className="seam" aria-hidden="true"><span><MoveHorizontal/></span></div>
            <input type="range" min="0" max="100" value={100-amount}
              onChange={e=>setFold(100-e.target.valueAsNumber)}
              aria-label="Compare ink and gold" aria-valuetext={amount+" percent gold"}/>
          </div>
          <Binding/>
          <div className="paper-copy">
            <h2>{amount === 0 ? <>The river<br/>in ink.</> : <>Ink into gold</>}</h2>
            {amount === 0 ? <>
              <p>Nashik &nbsp;/&nbsp; Simhastha 2027</p>
              <button onClick={()=>setFold(50)}><Map/>Unfold the ghats</button>
            </> : <p>Move the fold across the steps.<br/>Follow one line from paper to foil.</p>}
          </div>
          <div className="compare">
            <div role="group" aria-label="Drawing finishes">
              {["Watercolour","Compare","Gold foil"].map((s,i)=>
                <button key={s} aria-pressed={i===(amount===0 ? 0 : amount===100 ? 2 : 1)}
                  onClick={()=>setFold(i*50)}>{s}</button>)}
            </div>
            <a href="#editions">See the full bottle <ArrowRight/></a>
          </div>
        </div>
      </div>
    </section>
  );
}
