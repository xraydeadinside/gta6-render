import { continueRender, delayRender } from "remotion";

// UI fonts for the realistic YouTube / iOS pieces (Roboto, Inter, Material Symbols) and the typewriter cards on the evidence board.
const CSS = "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Inter:wght@400;600&family=Special+Elite&family=Permanent+Marker&family=Archivo:wdth,wght@100..125,800&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&display=block";
let started = false;
export function useFilmFonts() {
  if (started || typeof document === "undefined") return;
  started = true;
  const h = delayRender("film fonts");
  const link = document.createElement("link");
  link.rel = "stylesheet"; link.href = CSS;
  link.onload = () => {
    Promise.all([
      document.fonts.load("500 20px Roboto"), document.fonts.load("400 20px Roboto"), document.fonts.load("700 20px Roboto"),
      document.fonts.load("600 20px Inter"), document.fonts.load("400 20px Inter"),
      document.fonts.load('20px "Special Elite"'), document.fonts.load('20px "Permanent Marker"'), document.fonts.load("800 20px Archivo"),
      document.fonts.load('24px "Material Symbols Outlined"', "notifications"),
    ]).finally(() => continueRender(h));
  };
  link.onerror = () => continueRender(h);
  document.head.appendChild(link);
}

export const FLUENT = (n: string) => `https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/${encodeURIComponent(n)}/3D/${n.toLowerCase().replace(/ /g, "_")}_3d.png`;
