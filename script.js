"use strict";

// Open external links in a new tab
document.querySelectorAll('a[href^="http"]').forEach(link => {
  link.target = "_blank";
});

// Navigation and scroll progress
const pageHeader = document.querySelector(".header");
const scrollProgress = document.getElementById("scroll-progress");
const navigationItems = [...document.querySelectorAll("#navigation .btn")]
  .map(link => {
    const target = link.getAttribute("href");
    const id = target === "#" ? "nav-info" : target.slice(1);
    return { link, section: document.getElementById(id) };
  })
  .filter(item => item.section);

function updateActiveNavigation() {
  if (!pageHeader || navigationItems.length === 0) return;

  const fixedHeader = getComputedStyle(pageHeader).position === "fixed";
  const offset = fixedHeader
    ? pageHeader.getBoundingClientRect().bottom + 20
    : 16;

  let activeIndex = 0;
  navigationItems.forEach(({ section }, index) => {
    if (section.getBoundingClientRect().top <= offset) activeIndex = index;
  });

  navigationItems.forEach(({ link }, index) => {
    const active = index === activeIndex;
    link.classList.toggle("active", active);
    if (active) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function updateScrollProgress() {
  if (!scrollProgress) return;

  const scroller = document.scrollingElement || document.documentElement;
  const scrollHeight = scroller.scrollHeight - scroller.clientHeight;
  const progress = scrollHeight > 0
    ? Math.max(0, Math.min(100, scroller.scrollTop / scrollHeight * 100))
    : 0;

  scrollProgress.style.width = `${progress}%`;
}

function updateLayout() {
  updateActiveNavigation();
  updateScrollProgress();
}

// Coalesce scroll, resize and visibility changes into a single frame.
let layoutUpdatePending = false;
function scheduleLayoutUpdate() {
  if (layoutUpdatePending) return;

  layoutUpdatePending = true;
  requestAnimationFrame(() => {
    layoutUpdatePending = false;
    updateLayout();
  });
}

window.addEventListener("scroll", scheduleLayoutUpdate, { passive: true });
["resize", "hashchange", "load", "pageshow"].forEach(event => {
  window.addEventListener(event, scheduleLayoutUpdate);
});

// The native news archive can change the document height.
document.querySelector(".news-archive")?.addEventListener("toggle", scheduleLayoutUpdate);

// Shared visibility control
function setVisibility(elements, isVisible) {
  elements.forEach(element => {
    element.hidden = !isVisible(element);
  });
}

function bindDisclosure(buttonSelector, targetSelector, labels) {
  const button = document.querySelector(buttonSelector);
  const elements = document.querySelectorAll(targetSelector);
  if (!button || elements.length === 0) return;

  button.addEventListener("click", () => {
    const expanded = button.getAttribute("aria-expanded") !== "true";
    setVisibility(elements, () => expanded);
    button.setAttribute("aria-expanded", expanded);

    if (labels) {
      button.textContent = expanded ? labels.expanded : labels.collapsed;
    }

    scheduleLayoutUpdate();
  });
}

bindDisclosure(".appointments-toggle", ".appointment-details", {
  expanded: "(show less)",
  collapsed: "(show more)"
});
bindDisclosure(".past-toggle", "#pastlist");

// Publication filtering by grant (row striping is done in CSS)
const publicationLinks = document.querySelectorAll("[data-publication-filter]");
const publications = document.querySelectorAll(".publication-list > li");
const publicationMenu = document.querySelector(".headallpub");
const selectedHeading = document.querySelector(".publication-selected");
const selectedGrant = document.querySelector(".selected-grant");

// Number the full list from the bottom up (filtering keeps these numbers) and
// add each grant's icon, copied from the grant menu.
publications.forEach((publication, index) => {
  const icons = (publication.dataset.grants || "").split(" ").filter(Boolean)
    .map(grant => document.querySelector(`[data-publication-filter="${grant}"] img`))
    .filter(Boolean)
    .flatMap(icon => [" ", icon.cloneNode()]);
  publication.prepend(`(${publications.length - index})`, ...icons);
});

function filterPublications(link) {
  const grant = link.dataset.publicationFilter;
  const showAll = grant === "all";

  setVisibility(publications, publication =>
    showAll || (publication.dataset.grants || "").split(" ").includes(grant)
  );

  publicationMenu.hidden = !showAll;
  selectedHeading.hidden = showAll;
  if (!showAll) selectedGrant.innerHTML = link.innerHTML;

  scheduleLayoutUpdate();
}

publicationLinks.forEach(link => {
  link.addEventListener("click", () => filterPublications(link));
});

updateLayout();
