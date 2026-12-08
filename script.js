"use strict";

// Always use the café's clock, even when the visitor is in another time zone.
const cafeClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  hourCycle: "h23"
});

function refreshHours() {
  const hour = Number(cafeClock.format(new Date()));
  const open = hour >= 10 && hour < 22;
  for (const badge of document.querySelectorAll("[data-hours]")) {
    badge.textContent = open ? "Open · Until 10 PM" : "Closed · Opens 10 AM";
    badge.classList.toggle("open", open);
  }
}
refreshHours();
window.setInterval(refreshHours, 15000);
document.addEventListener("visibilitychange", refreshHours);

// Menu cards live in menu.html so visitors can browse even without JavaScript.
// The URL preserves a selected category for bookmarks and shared links.
const filters = document.querySelector(".filters");
if (filters) {
  const sections = [...document.querySelectorAll("[data-category]")];
  const categories = ["All", ...sections.map(section => section.dataset.category)];
  const result = document.querySelector(".result");

  const budget = document.querySelector("#budget");
  let state = new URL(location.href);
  function applyFilter() {
    const requested = state.searchParams.get("category");
    const selected = categories.includes(requested) ? requested : "All";
    budget.checked = state.searchParams.get("budget") === "under300";
    let count = 0;
    for (const section of sections) {
      section.hidden = selected !== "All" && section.dataset.category !== selected;
      let matches = 0;
      for (const card of section.querySelectorAll(".item")) {
        const price = card.querySelector("p").textContent.match(/^₹(\d+)$/);
        card.hidden = budget.checked && (!price || Number(price[1]) >= 300);
        if (!card.hidden) matches++;
      }
      section.hidden ||= matches === 0;
      if (!section.hidden) count += matches;
    }
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.textContent === selected));
    }
    result.textContent = count ? count + (count === 1 ? " item" : " items") : "No dishes match. Try another category or turn off the budget filter.";
  }

  for (const category of categories) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category;
    button.addEventListener("click", () => {
      if (category === "All") state.searchParams.delete("category");
      else state.searchParams.set("category", category);
      updateAddress();
      applyFilter();
    });
    filters.append(button);
  }
  applyFilter();
  filters.hidden = false;
  function updateAddress() {
    // File previews keep filters in memory because file history support varies.
    if (location.protocol !== "file:" && location.href !== state.href) history.pushState(null, "", state);
  }
  budget.parentElement.hidden = false;
  budget.addEventListener("change", () => {
    if (budget.checked) state.searchParams.set("budget", "under300");
    else state.searchParams.delete("budget");
    updateAddress();
    applyFilter();
  });
  window.addEventListener("popstate", () => { state = new URL(location.href); applyFilter(); });
}
