"use strict";

const section = document.querySelector(".cinema-scroll");
const coinBadge = document.getElementById("site-coin-total");
if (coinBadge) window.EyebridgeCoins.display(coinBadge.querySelector("output"));
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const track = document.querySelector(".sights-track");
const sightsControls = document.querySelector(".sights-controls");
const prev = document.querySelector(".sight-prev");
const next = document.querySelector(".sight-next");
const originalSightCards = [...track.querySelectorAll(".sight-card")];

let targetMouseX = 0;
let targetMouseY = 0;
let mouseX = 0;
let mouseY = 0;
let targetScroll = 0;
let smoothScroll = 0;
let initialized = false;
let rafPending = false;
let sightCards = [];
const originalSightCount = originalSightCards.length;
let activeSight = originalSightCount;

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;

function smoothstep(e0, e1, v) {
  const x = clamp((v - e0) / (e1 - e0));
  return x * x * (3 - 2 * x);
}

function segmentInOut(s, a, b, c, d) {
  const enter = smoothstep(a, b, s);
  const exit = smoothstep(c, d, s);
  return { enter, exit, active: enter * (1 - exit) };
}

function getScrollDistance() {
  return clamp(-section.getBoundingClientRect().top, 0, section.offsetHeight - window.innerHeight);
}

function requestTick() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(update);
}

function update() {
  rafPending = false;
  targetScroll = getScrollDistance();
  if (!initialized || reduceMotion.matches) {
    smoothScroll = targetScroll;
    initialized = true;
  } else {
    smoothScroll = lerp(smoothScroll, targetScroll, 0.14);
  }
  if (Math.abs(smoothScroll - targetScroll) < 0.08) smoothScroll = targetScroll;

  mouseX = reduceMotion.matches ? 0 : lerp(mouseX, targetMouseX, 0.12);
  mouseY = reduceMotion.matches ? 0 : lerp(mouseY, targetMouseY, 0.12);

  const frame2 = segmentInOut(smoothScroll, 560, 900, 1300, 1620);
  const frame3 = segmentInOut(smoothScroll, 1760, 2140, 2540, 2700);
  const progress = clamp(smoothScroll / 2700);
  const introExit = smoothstep(90, 650, smoothScroll);
  const sightsEnterRaw = smoothstep(2760, 3560, smoothScroll);
  const sightsEnter = Math.pow(sightsEnterRaw, 1.55);
  if (coinBadge) coinBadge.hidden = sightsEnter <= 0.01;
  const sightsControlsEnter = smoothstep(3360, 3660, smoothScroll);
  const blurActive = clamp(frame2.active + frame3.active);
  const frame2Opacity = frame2.active * (1 - frame3.enter);
  const splitDrift = Math.pow(frame2.enter, 1.5);
  const panel2Opacity = frame2.active * (1 - frame2.exit);
  const panel3Opacity = frame3.active * (1 - frame3.exit);
  const backScale = 0.76 + progress * 0.2 + frame2.enter * 0.18 + frame3.enter * 0.16;
  const sharedHeroY = progress * -74;
  const sharedHeroScale = progress * 0.23;
  const sightsScreenTop = Math.min(220, Math.max(112, window.innerHeight * 0.19)) - 50;
  const sightsParentTop = window.innerHeight - (window.innerHeight - sightsScreenTop) / backScale;

  root.style.setProperty("--mx", (reduceMotion.matches ? 0 : mouseX).toFixed(4));
  root.style.setProperty("--my", (reduceMotion.matches ? 0 : mouseY).toFixed(4));
  root.style.setProperty("--back-opacity", (1 - frame2.active * 0.06));
  root.style.setProperty("--back-x", `${mouseX * -12}px`);
  root.style.setProperty("--back-y", `${mouseY * -4}px`);
  root.style.setProperty("--back-scale", backScale);
  root.style.setProperty("--four-y", `${10 + progress * 10}vh`);
  root.style.setProperty("--four-scale", 0.78 + progress * 0.16);
  root.style.setProperty("--bazaar-y", `${20 - progress * 8}vh`);
  root.style.setProperty("--blur-px", `${blurActive * 14}px`);
  root.style.setProperty("--back-brightness", 1 - blurActive * 0.255);
  root.style.setProperty("--bazaar-blur-px", `${frame2.active * 14}px`);
  root.style.setProperty("--bazaar-brightness", 1 - frame2.active * 0.255 - frame3.active * 0.06);
  root.style.setProperty("--bazaar-saturation", 1 + frame3.active * 0.18);
  root.style.setProperty("--shade-opacity", "1");
  root.style.setProperty("--shade-z", frame2.active > 0.02 ? "2" : "0");
  root.style.setProperty("--shade-top-alpha", blurActive * 0.465);
  root.style.setProperty("--shade-mid-alpha", blurActive * 0.42);
  root.style.setProperty("--shade-bottom-alpha", blurActive * 0.51);
  root.style.setProperty("--title-y", `${introExit * -210}px`);
  root.style.setProperty("--title-scale", 1 - introExit * 0.08);
  root.style.setProperty("--title-opacity", 1 - introExit);
  root.style.setProperty("--bridge-x", `calc(-50% + ${mouseX * 18}px)`);
  root.style.setProperty("--bridge-y", `${mouseY * 8 + sharedHeroY - frame2.exit * 760}px`);
  root.style.setProperty("--bridge-bottom", `${5 - frame2.enter * 13}vh`);
  root.style.setProperty("--bridge-width", `${67.2 + frame2.enter * 37.8}vw`);
  root.style.setProperty("--bridge-scale", 1.02 + sharedHeroScale + frame2.exit * 0.46);
  root.style.setProperty("--split-left-x", `calc(-50% + ${-splitDrift * 46}vw + ${mouseX * 22}px)`);
  root.style.setProperty("--split-left-y", `${mouseY * 10 + sharedHeroY - splitDrift * 180}px`);
  root.style.setProperty("--split-left-scale", 1 + sharedHeroScale + frame2.enter * 0.74);
  root.style.setProperty("--split-right-x", `calc(-50% + ${ splitDrift * 46}vw + ${mouseX * 22}px)`);
  root.style.setProperty("--split-right-y", `${mouseY * 10 + sharedHeroY - splitDrift * 180}px`);
  root.style.setProperty("--split-right-scale", 1 + sharedHeroScale + frame2.enter * 0.74);
  root.style.setProperty("--frame2-opacity", frame2Opacity);
  root.style.setProperty("--frame2-x", `calc(-50% + ${mouseX * 10}px)`);
  root.style.setProperty("--frame2-y", `calc(-50% + ${mouseY * 8 - frame2.exit * 150}px)`);
  root.style.setProperty("--frame2-scale", 1.06 + frame2.enter * 0.08 + frame2.exit * 0.08);
  root.style.setProperty("--intro-copy-y", `${introExit * 90}px`);
  root.style.setProperty("--intro-copy-opacity", 1 - introExit);
  root.style.setProperty("--panel2-opacity", panel2Opacity);
  root.style.setProperty("--panel2-y", `calc(-50% + ${-frame2.exit * 86 + (1 - frame2.enter) * 58}px)`);
  root.style.setProperty("--panel3-opacity", panel3Opacity);
  root.style.setProperty("--panel3-y", `calc(-50% + ${-frame3.exit * 86 + (1 - frame3.enter) * 58}px)`);
  root.style.setProperty("--sights-opacity", sightsEnter);
  root.style.setProperty("--sights-controls-opacity", sightsControlsEnter);
  sightsControls.classList.toggle("is-ready", sightsControlsEnter > 0.98);
  root.style.setProperty("--sights-visibility", sightsEnter > 0.01 ? "visible" : "hidden");
  root.style.setProperty("--sights-y", "0px");
  root.style.setProperty("--sights-enter-x", `${(1 - sightsEnter) * 420}vw`);
  root.style.setProperty("--sights-scale", 1 / backScale);
  root.style.setProperty("--sights-top", `${sightsParentTop}px`);
  root.style.setProperty("--sights-screen-top", `${sightsScreenTop}px`);
  sightsControls.inert = sightsControlsEnter <= 0.98;

  if (Math.abs(smoothScroll - targetScroll) > 0.08 ||
      Math.abs(mouseX - targetMouseX) > 0.001 ||
      Math.abs(mouseY - targetMouseY) > 0.001) {
    requestTick();
  }
}

function setupSightSlider() {
  track.replaceChildren();
  for (let setIndex = 0; setIndex < 3; setIndex++) {
    originalSightCards.forEach((original, cardIndex) => {
      const clone = original.cloneNode(true);
      clone.dataset.sightIndex = setIndex * originalSightCount + cardIndex;
      clone.addEventListener("click", () => selectSightCard(clone));
      clone.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectSightCard(clone);
        }
      });
      track.append(clone);
    });
  }
  sightCards = [...track.querySelectorAll(".sight-card")];
  activeSight = originalSightCount;
  track.addEventListener("transitionend", normalizeSightSlider);
  updateSightSlider();
}

function updateSightSlider() {
  const cardWidth = sightCards[0].offsetWidth;
  const gap = parseFloat(getComputedStyle(track).columnGap || "0");
  root.style.setProperty("--sights-shift", `${-(cardWidth + gap) * activeSight}px`);
  sightCards.forEach((card, index) => card.classList.toggle("is-active", index === activeSight));
}

function moveSightSlider(dir) {
  const nextSight = activeSight + dir;
  // Keep a valid copy in view if repeated clicks outrun the CSS transition.
  if (nextSight < 0 || nextSight >= sightCards.length) {
    jumpSightSlider(nextSight - dir * originalSightCount);
    return;
  }
  activeSight = nextSight;
  updateSightSlider();
  if (reduceMotion.matches) normalizeSightSlider();
}

function selectSightCard(card) {
  if (card.dataset.sightUrl) {
    window.location.assign(card.dataset.sightUrl);
    return;
  }
  const index = Number(card.dataset.sightIndex);
  if (!Number.isFinite(index)) return;
  activeSight = index;
  updateSightSlider();
  if (reduceMotion.matches) normalizeSightSlider();
}

function jumpSightSlider(index) {
  track.classList.add("is-jumping");
  activeSight = index;
  updateSightSlider();
  requestAnimationFrame(() => requestAnimationFrame(() => track.classList.remove("is-jumping")));
}

function normalizeSightSlider() {
  if (activeSight >= originalSightCount * 2) {
    jumpSightSlider(activeSight - originalSightCount);
  } else if (activeSight < originalSightCount) {
    jumpSightSlider(activeSight + originalSightCount);
  }
}

window.addEventListener("scroll", requestTick, { passive: true });
window.addEventListener("resize", () => {
  updateSightSlider();
  requestTick();
});
window.addEventListener("pointermove", (event) => {
  if (reduceMotion.matches) return;
  targetMouseX = event.clientX / window.innerWidth - 0.5;
  targetMouseY = event.clientY / window.innerHeight - 0.5;
  requestTick();
}, { passive: true });
reduceMotion.addEventListener("change", () => {
  targetMouseX = 0;
  targetMouseY = 0;
  if (reduceMotion.matches) normalizeSightSlider();
  requestTick();
});
prev.addEventListener("click", () => moveSightSlider(-1));
next.addEventListener("click", () => moveSightSlider(1));

// Header links seek into the sticky stage without adding elements to its paint order.
const chapters = new Map([["#cinema", 0], ["#bridge", 900], ["#bazaar", 2140], ["#routes", 3700]]);
function seekChapter(hash, behavior) {
  const distance = chapters.get(hash);
  if (distance === undefined) return;
  const sectionTop = section.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: sectionTop + distance, behavior });
}

document.querySelector(".site-header").addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  seekChapter(link.hash, reduceMotion.matches ? "instant" : "smooth");
});
window.addEventListener("hashchange", () => seekChapter(location.hash || "#cinema", "instant"));

setupSightSlider();
seekChapter(location.hash, "instant");
requestTick();
