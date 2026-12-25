// Altın yol: duraklar arasında kıvrılır; sayfa kaydıkça bir kayan yıldız yolu aydınlatarak iner.
(() => {
  const main = document.querySelector("main"), host = document.querySelector(".yol");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const EYE = 0.6; // yıldız ekranın bu yüksekliğinde durur
  let size = "", anims = [], onScroll = null;

  function build() {
    const box = main.getBoundingClientRect(), W = Math.round(box.width), H = Math.round(box.height), vh = innerHeight;
    const key = [W, H, W < 900 ? 0 : vh].join(); // telefonda adres çubuğu açılıp kapanınca baştan çizilmez
    if (key === size) return;
    size = key;
    const stops = [...document.querySelectorAll("[data-yol]")].map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    });
    const swing = W < 900 ? Math.min(110, W * 0.24) : 24, pts = [];
    for (let i = 0; i + 1 < stops.length; i++) {
      const a = stops[i], b = stops[i + 1], n = Math.max(2, Math.round((b.y - a.y) / 14)), side = i % 2 ? -1 : 1;
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n;
        pts.push({ x: a.x + ((b.x - a.x) * (1 - Math.cos(Math.PI * t))) / 2 + side * swing * Math.sin(2 * Math.PI * t), y: a.y + (b.y - a.y) * t });
      }
    }
    const d = "M" + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L");
    host.innerHTML = `<svg class="sonuk"><path d="${d}"/></svg><div><svg><path class="hale" d="${d}"/><path class="altin" d="${d}"/></svg></div><i class="yildiz"></i>`;
    anims.forEach((a) => a.cancel());
    anims = [];
    if (onScroll) removeEventListener("scroll", onScroll);
    onScroll = null;
    if (calm.matches) return; // hareket istemeyene yol baştan aydınlık

    const range = document.documentElement.scrollHeight - vh, top = box.top + scrollY, last = pts[pts.length - 1].y;
    if (range <= 0) return;
    const at = (y) => { // yolun y yüksekliğindeki yeri ve yönü
      let k = pts.findIndex((p) => p.y >= y);
      if (k < 1) k = k < 0 ? pts.length - 1 : 1;
      const a = pts[k - 1], b = pts[k], t = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1)));
      return { x: a.x + (b.x - a.x) * t, turn: Math.atan2(a.x - b.x, b.y - a.y) };
    };
    const n = Math.min(260, Math.ceil(range / 24)), star = [], clip = [], inner = [];
    for (let k = 0; k <= n; k++) {
      const y = Math.min(last, Math.max(pts[0].y, (k / n) * range + EYE * vh - top)), p = at(y);
      star.push({ transform: `translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${p.turn.toFixed(3)}rad)` });
      clip.push({ transform: `translateY(${(y - H).toFixed(1)}px)` });
      inner.push({ transform: `translateY(${(H - y).toFixed(1)}px)` });
    }
    const timeline = "ScrollTimeline" in window ? new ScrollTimeline({ source: document.documentElement }) : null;
    const lit = host.querySelector("div"), parts = [[host.querySelector(".yildiz"), star], [lit, clip], [lit.firstChild, inner]];
    anims = parts.map(([el, frames]) => el.animate(frames, timeline ? { timeline, fill: "both" } : { duration: 1000, fill: "both" }));
    if (!timeline) {
      let waiting = false;
      const place = () => { waiting = false; anims.forEach((a) => (a.currentTime = Math.min(1, Math.max(0, scrollY / range)) * 1000)); };
      anims.forEach((a) => a.pause());
      place();
      onScroll = () => { if (!waiting) { waiting = true; requestAnimationFrame(place); } };
      addEventListener("scroll", onScroll, { passive: true });
    }
    parts[0][0].style.visibility = "visible";
  }

  if (main && host) {
    build();
    new ResizeObserver(() => requestAnimationFrame(build)).observe(main);
    calm.addEventListener("change", () => { size = ""; build(); });
    // Yıldız geçince durağın ışığı yanar (üstte kalan bütün duraklar yanık sayılır, sayfanın sonuna atlansa da)
    const glow = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle("yandi", e.isIntersecting)), { rootMargin: `99999px 0px -${Math.round((1 - EYE) * 100)}% 0px` });
    document.querySelectorAll(".dugum").forEach((e) => glow.observe(e));
  }

  // Oyundan üç kare: yalnızca ekrandayken döner, dokununca durur
  const reel = document.querySelector(".kareler");
  if (reel) {
    let held = false, seen = false;
    const set = () => reel.classList.toggle("dur", held || !seen);
    new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; set(); }).observe(reel);
    reel.addEventListener("click", () => { held = !held; set(); });
  }

  // Dil listesi dışarı dokununca ya da Esc ile kapanır
  const langs = document.querySelector(".dil");
  if (langs) {
    addEventListener("click", (e) => { if (!langs.contains(e.target)) langs.open = false; });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && langs.open) { langs.open = false; langs.firstElementChild.focus(); } });
  }
})();
