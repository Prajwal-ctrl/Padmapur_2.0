"use client";

import { ArrowDown } from "lucide-react";
import { useRef } from "react";

const plates = [
  {
    name: "A legend of Nashik",
    image: "01-naradas-question",
    alt: "Narada looks up from his veena to the lotus that Brahma holds above the Sahyadri.",
    text: <>
      <h2 lang="mr">“आई, पद्मपुर हे नाव<br/>कसं पडलं गं?”</h2>
      <p>“Aai, how did Padmapur get its name?”</p>
      <i/>
      <h3 lang="mr">एकदा नारदांनी ब्रह्मदेवांना विचारलं,<br/>“पवित्र भूमी कुठे आहे?”</h3>
      <p>One day, the sage Narada asked Brahma,<br/>“Where can I find sacred ground?”</p>
    </>,
  },
  {
    name: "The falling lotus",
    image: "02-the-falling-lotus",
    alt: "A single pink lotus descends over the winding river and the flat-topped hills.",
    text: <>
      <h2 lang="mr">“हे कमळ जिथे पडेल,<br/>तीच पवित्र भूमी.”</h2>
      <p>“Wherever my lotus falls,” Brahma replied,<br/>“there you’ll find sacred ground.”</p>
      <i/>
      <h3 lang="mr">आणि ब्रह्मदेवांनी हातातलं कमळ<br/>अलगद सोडलं.</h3>
      <p>Then, gently, he opened his hand.</p>
    </>,
  },
  {
    name: "The lotus city",
    image: "03-the-lotus-city",
    alt: "In the heart of a pink lotus, Nashik’s temple spires and river steps rise above the petals.",
    text: <>
      <h2 lang="mr">पद्मपुर</h2>
      <p>Padmapur</p>
      <i/>
      <h3 lang="mr">कमळ जिथे विसावलं, तिथे<br/>ब्रह्मदेवांनी नगर वसवलं.<br/>पद्म म्हणजे कमळ. <br/>पुर म्हणजे नगर.</h3>
      <p>Where the lotus came to rest,<br/>Brahma founded a city.</p>
      <p>Padma, the lotus. <br/>Pur, the city.</p>
    </>,
  },
  {
    name: "By the Godavari",
    image: "04-our-nashik",
    alt: "Aai turns to her grown daughter beside the Godavari. A lotus rests next to a brass water pot.",
    text: <>
      <h2 lang="mr">“म्हणजे आपलं नाशिक?”<br/>“हो गं. आपलं नाशिक.”</h2>
      <i/>
      <p>“You mean our Nashik?”<br/>“Yes, love. Our Nashik.”</p>
      <small>A retelling of a legend recorded in<br/>Jinaprabhasuri’s <em>Vividhatirthakalpa</em>, chapter&nbsp;28.</small>
    </>,
  },
];

export default function LotusLegend() {
  const book = useRef<HTMLElement>(null);
  function read(index: number) {
    const rect = book.current!.getBoundingClientRect();
    const height = document.getElementById("top")!.getBoundingClientRect().height;
    window.scrollTo({ top: scrollY + rect.top + (rect.height - height) * index / (plates.length - 1) });
  }
  return (
    <section id="legend" aria-label="Why Padmapur? A legend of Nashik" ref={book}>
      <div className="reel">
        <div className="tale">
          {plates.map(({name, image, text, alt}, i) => (
            <article key={image} data-plate={i} aria-label={name}>
              <img src={"/lotus/" + image + ".webp"} width="1672" height="941" loading="lazy"
                alt={alt} draggable="false"/>
              <div className="dialogue">
                <div className="eyebrow">{name}</div>
                {text}
              </div>
            </article>
          ))}
          <div className="folio" role="group" aria-label="Illustrated story">
            {plates.map(({name}, i) =>
              <button key={name} onClick={() => read(i)} aria-label={name}
                aria-current={i === 0 ? "step" : undefined}>0{i+1}</button>)}
            <a href="#story" aria-label="Continue to The river in ink"><ArrowDown/></a>
          </div>
        </div>
      </div>
    </section>
  );
}
