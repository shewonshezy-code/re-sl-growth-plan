"use strict";

const budgets = {
  "all-in": {
    label: "All-in ceiling",
    facebook: 22_600,
    instagram: 33_900,
    note: "Leaves LKR 70 of headroom under the all-in ceiling using the stated reserves.",
  },
  media: {
    label: "Ads only",
    facebook: 30_000,
    instagram: 45_000,
    note: "Requires LKR 22,500 beyond the media budget for the planning allowances, subject to approval.",
  },
};

const cases = {
  downside: { label: "Downside", costFb: 225, costVisit: 35, followRate: 0.06 },
  base: { label: "Base case", costFb: 125, costVisit: 25, followRate: 0.10 },
  upside: { label: "Upside", costFb: 75, costVisit: 16, followRate: 0.14 },
};

const policy = {
  runDays: 30,
  reviewDay: 9,
  billingRate: 0.22,
  badge: 6_000,
  fbCpm: 350,
  igCpm: 425,
  fbFrequency: 2,
  igFrequency: 1.8,
  interactionRate: 0.008,
  reachChartLimit: 60_000,
};

const exact = new Intl.NumberFormat("en-LK");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const formatMoney = (value) => "LKR " + exact.format(value);
const compact = (value) => Math.round(value / 1000) + "k";

function calculate(budget, sensitivity) {
  const { facebook, instagram } = budget;
  const media = facebook + instagram;
  const billing = Math.round(media * policy.billingRate);
  const fbImpressions = facebook / policy.fbCpm * 1000;
  const igImpressions = instagram / policy.igCpm * 1000;
  const impressions = fbImpressions + igImpressions;
  const rawIgVisits = instagram / sensitivity.costVisit;

  return {
    facebook,
    instagram,
    media,
    billing,
    badge: policy.badge,
    total: media + billing + policy.badge,
    daily: Math.round(media / policy.runDays),
    dayNine: Math.round(media / policy.runDays * policy.reviewDay),
    fbActions: Math.round(facebook / sensitivity.costFb),
    igVisits: Math.round(rawIgVisits),
    igFollows: Math.round(rawIgVisits * sensitivity.followRate),
    impressions: Math.round(impressions),
    fbReach: Math.round(fbImpressions / policy.fbFrequency),
    igReach: Math.round(igImpressions / policy.igFrequency),
    interactions: Math.round(impressions * policy.interactionRate),
    costFb: sensitivity.costFb,
    costVisit: sensitivity.costVisit,
    costFollow: Math.round(sensitivity.costVisit / sensitivity.followRate),
    followRate: sensitivity.followRate,
  };
}

const binders = {
  money: [...document.querySelectorAll("[data-money]")],
  number: [...document.querySelectorAll("[data-number]")],
  percent: [...document.querySelectorAll("[data-percent]")],
  segment: [...document.querySelectorAll("[data-segment]")],
  plot: [...document.querySelectorAll("[data-plot]")],
};

function updateText(element, next, animate) {
  if (element.textContent === next) return;
  element.textContent = next;

  if (animate && !reducedMotion.matches && element.animate) {
    element.getAnimations().forEach((animation) => animation.cancel());
    element.animate(
      [{ opacity: 0.6, transform: "translateY(3px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 300, easing: "cubic-bezier(.22,.61,.36,1)" },
    );
  }
}

const estimateStatus = document.getElementById("estimate-status");
const budgetMessage = document.querySelector('[data-text="budget-note"]');

function updateModel(announce = false) {
  const budget = budgets[document.querySelector('input[name="budget"]:checked').value];
  const sensitivity = cases[document.querySelector('input[name="forecast"]:checked').value];
  const model = calculate(budget, sensitivity);

  for (const element of binders.money) {
    updateText(element, formatMoney(model[element.dataset.money]), announce);
  }
  for (const element of binders.number) {
    const value = model[element.dataset.number];
    const abbreviated = element.dataset.format === "compact";
    updateText(element, abbreviated ? compact(value) : exact.format(value), announce);
    if (abbreviated) element.title = exact.format(value);
  }
  for (const element of binders.percent) {
    updateText(element, Math.round(model[element.dataset.percent] * 100) + "%", announce);
  }
  for (const element of binders.segment) {
    const share = model[element.dataset.segment] / model.total;
    element.style.setProperty("--part", (share * 100).toFixed(4) + "%");
  }
  for (const element of binders.plot) {
    const key = element.dataset.plot;
    const share = key === "followRate" ? model[key] : model[key] / policy.reachChartLimit;
    element.style.setProperty("--fill", (Math.min(1, share) * 100).toFixed(4) + "%");
  }
  budgetMessage.textContent = budget.note;

  if (announce) {
    estimateStatus.textContent =
      budget.label + ", " + sensitivity.label + ". " + formatMoney(model.total) +
      " total. Estimated " + exact.format(model.fbActions) + " Facebook direct Page actions and " +
      exact.format(model.igFollows) + " Instagram gross follows.";
  }
}

for (const input of document.querySelectorAll('input[name="budget"], input[name="forecast"]')) {
  input.addEventListener("change", () => updateModel(true));
}
updateModel();

const tablist = document.querySelector(".week-tabs");
const weekTabs = [...tablist.querySelectorAll('[role="tab"]')];
let selectedWeek = 0;

function selectWeek(index, moveFocus = false) {
  const changed = index !== selectedWeek;
  weekTabs.forEach((tab, position) => {
    const selected = position === index;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panel.hidden = !selected;
    panel.classList.toggle("panel-enter", changed && selected);
  });

  selectedWeek = index;
  if (moveFocus) weekTabs[index].focus();
}

weekTabs.forEach((tab, index) => tab.addEventListener("click", () => selectWeek(index)));
tablist.addEventListener("keydown", (event) => {
  let next;
  if (event.key === "ArrowRight") next = (selectedWeek + 1) % weekTabs.length;
  if (event.key === "ArrowLeft") next = (selectedWeek - 1 + weekTabs.length) % weekTabs.length;
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = weekTabs.length - 1;
  if (next === undefined) return;
  event.preventDefault();
  selectWeek(next, true);
});
selectWeek(0);
tablist.hidden = false;

const chapters = [...document.querySelectorAll(".chapter")];
const navigation = [...document.querySelectorAll(".chapter-nav a")];
const header = document.querySelector(".site-header");
const progress = document.querySelector(".reading-progress span");
const notes = {
  overview: "Open with the goal for both pages and the proposed 30-day window.",
  campaigns: "Show the two lead creatives and explain what counts as a result on each platform.",
  budget: "Confirm what the LKR 75,000 covers. Switch between the two options to show the difference.",
  forecast: "Start with the base case. Use the range to explain how visit cost and follow-through change results.",
  calendar: "Show the first week. Confirm the publishing date and which cuts need to be cleared.",
  review: "Agree on the Day 9 review and what goes in the weekly update.",
  verification: "Confirm which profiles to submit, the badge reserve and the three launch decisions.",
};

const presentStart = document.getElementById("present-start");
const presentControls = document.getElementById("present-controls");
const presentStep = document.getElementById("present-step");
const presentTitle = document.getElementById("present-title");
const presentNote = document.getElementById("present-note");
const presentBack = document.getElementById("present-back");
const presentNext = document.getElementById("present-next");
const presentClose = document.getElementById("present-close");
let activeChapter = -1;
let presentationChapter = 0;
let ignoreScrollUntil = 0;
let scrollFrame = 0;

function updatePresentation(index) {
  presentationChapter = index;
  const chapter = chapters[index];
  presentStep.textContent = (index + 1) + " / " + chapters.length;
  presentTitle.textContent = chapter.dataset.title;
  presentNote.textContent = notes[chapter.id];
  presentBack.disabled = index === 0;
  presentNext.textContent = index === chapters.length - 1 ? "Finish" : "Next";
}

function syncScroll() {
  scrollFrame = 0;
  const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = "scaleX(" + (scrollRange > 0 ? Math.min(1, window.scrollY / scrollRange) : 0) + ")";
  const readingLine = Math.max(header.getBoundingClientRect().bottom + 94, 190);
  let index = 0;
  for (const [position, chapter] of chapters.entries()) {
    if (chapter.getBoundingClientRect().top > readingLine) break;
    index = position;
  }

  if (index !== activeChapter) {
    activeChapter = index;
    for (const link of navigation) {
      if (link.hash === "#" + chapters[index].id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  if (!presentControls.hidden && performance.now() > ignoreScrollUntil && index !== presentationChapter) {
    updatePresentation(index);
  }
}

function scheduleSync() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(syncScroll);
}

function goToChapter(index) {
  if (index < 0 || index >= chapters.length) return;
  ignoreScrollUntil = performance.now() + (reducedMotion.matches ? 80 : 850);
  updatePresentation(index);
  const chapter = chapters[index];
  chapter.scrollIntoView({
    behavior: reducedMotion.matches ? "instant" : "smooth",
    block: "start",
  });
  history.replaceState(null, "", "#" + chapter.id);
}

function closePresentation() {
  presentControls.hidden = true;
  document.body.classList.remove("presenting");
  presentStart.setAttribute("aria-expanded", "false");
  presentStart.focus({ preventScroll: true });
}

presentStart.addEventListener("click", () => {
  if (!presentControls.hidden) {
    closePresentation();
    return;
  }
  syncScroll();
  updatePresentation(Math.max(0, activeChapter));
  presentControls.hidden = false;
  presentStart.setAttribute("aria-expanded", "true");
  document.body.classList.add("presenting");
  presentNext.focus({ preventScroll: true });
});
presentBack.addEventListener("click", () => goToChapter(presentationChapter - 1));
presentNext.addEventListener("click", () => {
  if (presentationChapter === chapters.length - 1) closePresentation();
  else goToChapter(presentationChapter + 1);
});
presentClose.addEventListener("click", closePresentation);
document.addEventListener("keydown", (event) => {
  if (presentControls.hidden || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === "Escape") {
    closePresentation();
    return;
  }

  const control = event.target instanceof Element && event.target.closest("input, select, textarea, [contenteditable], [role=tablist]");
  if (control || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
  event.preventDefault();
  goToChapter(presentationChapter + (event.key === "ArrowRight" ? 1 : -1));
});

window.addEventListener("scroll", scheduleSync, { passive: true });
window.addEventListener("resize", scheduleSync, { passive: true });
window.addEventListener("hashchange", () => {
  ignoreScrollUntil = 0;
  scheduleSync();
});
document.fonts.ready.then(scheduleSync);
scheduleSync();

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("revealed");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.09 });
  for (const element of document.querySelectorAll(".reveal")) reveal.observe(element);
}

document.documentElement.classList.add("js");
