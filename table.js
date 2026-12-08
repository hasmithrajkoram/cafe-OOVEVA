"use strict";

// Read the visible menu once. The cards remain the source of names, images and prices.
(() => {
  const $ = id => document.getElementById(id);
  const dishes = new Map();
  const money = value => "₹" + value.toLocaleString("en-IN", {maximumFractionDigits: 2});
  function button(label, action, accessibleLabel = label) {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "small-btn";
    node.textContent = label;
    node.setAttribute("aria-label", accessibleLabel);
    node.addEventListener("click", action);
    return node;
  }
  for (const card of document.querySelectorAll(".item")) {
    const name = card.querySelector("h3").textContent;
    const amount = card.querySelector("p").textContent.match(/^₹(\d+)$/);
    dishes.set(name, {price: amount ? Number(amount[1]) : null, image: card.querySelector("img").src});
    card.lastElementChild.append(button("+ Add", () => add([name]), "Add " + name + " to table"));
  }

  // localStorage is optional. A private or offline session can still use the tray.
  const storageKey = "ooveva-table-v1";
  const counts = new Map();
  let people = 1;
  const validCount = n => Number.isInteger(n) && n >= 1 && n <= 99;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (validCount(saved?.people)) people = saved.people;
    for (const [name, count] of Object.entries(saved?.items || {})) {
      if (dishes.has(name) && validCount(count)) counts.set(name, count);
    }
  } catch {}
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({people, items: Object.fromEntries(counts)})); } catch {}
  }
  let timer;
  function announce(message) {
    $("added").textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => { $("added").textContent = ""; }, 2300);
  }
  function add(names) {
    if (names.some(name => (counts.get(name) || 0) >= 99)) {
      announce("The limit is 99 of each dish."); return;
    }
    for (const name of names) counts.set(name, (counts.get(name) || 0) + 1);
    save();
    render();
    announce(names.join(" + ") + " added to your table.");
  }
  function change(name, delta) {
    const next = counts.get(name) + delta;
    if (next > 99) return;
    if (next <= 0) counts.delete(name);
    else counts.set(name, next);
    save();
    render();
    const row = [...$("tray-items").children].find(li => li.dataset.name === name);
    (row?.querySelector(delta > 0 && next < 99 ? ".increase" : ".decrease") || $("close-table")).focus();
  }

  function render() {
    const list = $("tray-items");
    list.replaceChildren();
    let subtotal = 0, quantity = 0, pending = 0;
    const lines = ["Our table at OOVEVA"];
    for (const [name, count] of counts) {
      const {price} = dishes.get(name);
      const amount = price === null ? "Price to confirm" : money(price * count);
      if (price === null) pending += count;
      else subtotal += price * count;
      quantity += count;
      const row = document.createElement("li");
      row.dataset.name = name;
      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = name;
      info.append(title, document.createElement("br"), amount);
      const controls = document.createElement("div");
      controls.className = "stepper";
      const minus = button("−", () => change(name, -1), "Remove one " + name);
      minus.classList.add("decrease");
      const plus = button("+", () => change(name, 1), "Add one " + name);
      plus.classList.add("increase");
      plus.disabled = count === 99;
      controls.append(minus, String(count), plus);
      row.append(info, controls);
      list.append(row);
      lines.push(count + " × " + name + " — " + amount);
    }
    $("table-count").textContent = quantity;
    $("diners").value = people;
    const total = (pending ? "Known subtotal " : "Estimated total ") + money(subtotal);
    const split = money(subtotal / people) + " per person" + (pending ? " before unpriced items" : "");
    const note = pending ? " · " + pending + " awaiting price confirmation" : "";
    $("estimate").textContent = quantity ? total + " · " + split + note : "Your table is empty. Add a dish from the menu.";
    const share = $("share-list");
    share.hidden = !quantity;
    lines.push(total + note, "Split between " + people + ": " + split);
    share.href = "https://wa.me/?text=" + encodeURIComponent(lines.join("\n"));
  }
  $("diners").addEventListener("change", event => {
    const n = event.target.valueAsNumber;
    if (validCount(n)) people = n;
    save(); render();
  });
  $("open-table").addEventListener("click", () => $("table-dialog").showModal());
  $("close-table").addEventListener("click", () => $("table-dialog").close());

  // Recommendations use only drinks listed in the espresso and cold-coffee menu.
  const coffees = {
    hot: {classic: ["Espresso", "Macchiato"], creamy: ["Cafe Latte", "Mochacciano"], fruity: []},
    iced: {classic: ["Iced Citrus Brew"], creamy: ["Ooveva Cold Coffee"], fruity: ["Iced Citrus Brew", "Berry Brew"]}
  };
  $("coffee-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const names = coffees[form.elements.temp.value][form.elements.taste.value];
    const output = $("coffee-results");
    output.replaceChildren();
    if (!names.length) output.append("Our fruit-forward coffees are iced. Try Iced Citrus Brew or Berry Brew below.");
    for (const name of names.length ? names : coffees.iced.fruity) {
      const dish = dishes.get(name);
      if (!dish) continue;
      const row = document.createElement("div");
      row.className = "recommend";
      const img = document.createElement("img");
      img.src = dish.image; img.alt = "";
      row.append(img, name + " · " + money(dish.price), button("+ Add", () => add([name]), "Add " + name));
      output.append(row);
    }
  });

  for (const names of [["Espresso", "Blueberry Cheese Cake"], ["Paneer Tikka Pizza", "Minty Melon"], ["Garden Grill Sandwich", "Iced Citrus Brew"]]) {
    if (!names.every(name => dishes.has(name))) continue;
    const row = document.createElement("div");
    row.className = "recommend";
    const cost = names.reduce((sum, name) => sum + dishes.get(name).price, 0);
    row.append(names.join(" + ") + " · " + money(cost), button("Add both", () => add(names), "Add " + names.join(" and ")));
    $("pair-list").append(row);
  }
  render();
  $("table-tools").hidden = false;
})();
