"use strict";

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
    const bounds = section.getBoundingClientRect();
    const nested = navigationItems.some(({ section: parent }) =>
      parent !== section && parent.contains(section)
    );
    if (bounds.top <= offset && (!nested || bounds.bottom > offset)) {
      activeIndex = index;
    }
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

// Publication filtering and alternating row backgrounds
const publicationLinks = document.querySelectorAll("[data-publication-filter]");
const grantCategories = [...new Set(
  Array.from(publicationLinks, link => link.dataset.publicationFilter)
)].filter(category => category !== "all");

const publicationCategories = ["allpub", ...grantCategories];
const publications = document.querySelectorAll(
  "#nav-publications > p:is(" +
  publicationCategories.map(category => "." + category).join(", ") +
  ")"
);
const publicationHeadings = document.querySelectorAll(
  "#nav-publications > p:is(" +
  publicationCategories.map(category => ".head" + category).join(", ") +
  ")"
);

function updatePublicationStriping() {
  let visibleIndex = 0;
  publications.forEach(publication => {
    const striped = !publication.hidden && visibleIndex++ % 2 !== 0;
    publication.classList.toggle("publication-striped", striped);
  });
}

function filterPublications(category) {
  const showAll = category === "all";
  const headingClass = "head" + (showAll ? "allpub" : category);

  setVisibility(publications, publication =>
    showAll || publication.classList.contains(category)
  );
  setVisibility(publicationHeadings, heading =>
    heading.classList.contains(headingClass)
  );

  updatePublicationStriping();
  scheduleLayoutUpdate();
}

publicationLinks.forEach(link => {
  link.addEventListener("click", () => {
    filterPublications(link.dataset.publicationFilter);
  });
});

updatePublicationStriping();
updateLayout();
