import { App } from "./app.js";
import { TourDetail } from "./tour-detail.js";

/**
 * Shows the page one part at a time, like separate pages: Home, Tours, a tour,
 * search results, the basket and "Manage my reservation". The menu and the links
 * change the address's #name, and this module shows the part that holds it.
 *
 * Everything stays in one page, so the basket, a reservation and the chat are kept
 * while the visitor moves around, and the assistant's actions keep working.
 * The assistant opens as a chat panel at the bottom right, on every part.
 */
export class Views {
  /** The part shown when the address names none. */
  static HOME = "home";

  /** Start: show the part the address names and follow every later change. */
  static start() {
    Views.copyFeatured();
    Views.watchBasket();
    Views.patchReveal();
    Views.chat = document.getElementById("assistant");
    Views.bubble = document.getElementById("chat-bubble");
    Views.bubble.addEventListener("click", () => Views.toggleChat());
    Views.chat.querySelector(".chat-close").addEventListener("click", () => Views.toggleChat(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !Views.chat.hidden) Views.toggleChat(false);
    });
    window.addEventListener("hashchange", () => Views.route());
    // A search sent from the address (index.html?date=...) has already run: show its results.
    const shown = new URLSearchParams(location.search).get("date") ? "results" : location.hash.slice(1);
    Views.route(shown);
  }

  /**
   * Show the part for a #name: a tour (tour-<id>), the chat (assistant), a part, or
   * the part that holds the element with that id, scrolled to it.
   *
   * :param name: the name without "#", or the address's own when left out
   */
  static route(name = location.hash.slice(1)) {
    if (name === "assistant") {
      Views.toggleChat(true);
      return;
    }
    if (name.startsWith("tour-")) {
      Views.show("tour");
      Views.detail = new TourDetail(document, name.slice(5), App.page);
      Views.detail.render(document.getElementById("tour-view"));
      window.scrollTo(0, 0);
      return;
    }
    const target = name ? document.getElementById(name) : null;
    const view = target ? target.closest("[data-view]") : null;
    Views.show(view ? view.dataset.view : Views.HOME);
    if (target && target !== view) {
      target.scrollIntoView({ block: name === "find" ? "center" : "start" });
    } else {
      window.scrollTo(0, 0);
    }
  }

  /**
   * Show one part and hide the others, and mark its menu link.
   *
   * :param name: the part's data-view name
   */
  static show(name) {
    for (const view of document.querySelectorAll("main > [data-view]")) view.hidden = view.dataset.view !== name;
    const links = { home: "#home", trips: "#trips", tour: "#trips", results: "#find", basket: "#basket", manage: "#manage" };
    for (const link of document.querySelectorAll("header nav a")) {
      if (link.getAttribute("href") === links[name]) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    Views.current = name;
  }

  /**
   * Open or close the chat panel.
   *
   * :param open: true to open, false to close, or left out to switch
   */
  static toggleChat(open = Views.chat.hidden) {
    Views.chat.hidden = !open;
    Views.bubble.setAttribute("aria-expanded", String(open));
    Views.bubble.hidden = open;
    if (open) {
      const input = document.querySelector("#ns-input");
      if (input) input.focus({ preventScroll: true });
    } else {
      Views.bubble.focus({ preventScroll: true });
      if (location.hash === "#assistant") history.replaceState(null, "", location.pathname + location.search);
    }
  }

  /**
   * The page, or the assistant, may move focus to an element or scroll to one in a
   * hidden part, such as the basket after a reservation. Show that part first.
   */
  static patchReveal() {
    for (const name of ["focus", "scrollIntoView"]) {
      const original = HTMLElement.prototype[name];
      HTMLElement.prototype[name] = function reveal(...args) {
        const view = this.closest && this.closest("main > [data-view]");
        if (view && view.hidden) {
          Views.show(view.dataset.view);
          const id = view.dataset.view === "basket" ? "basket" : view.id;
          if (id && location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
        }
        return original.apply(this, args);
      };
    }
  }

  /**
   * Show the first four tour cards (best badge first) on Home too. Each copy draws
   * its own picture, so the copies are taken before the pictures are drawn into them.
   */
  static copyFeatured() {
    const list = document.getElementById("featured-list");
    for (const card of [...document.getElementById("tour-list").children].slice(0, 4)) {
      const copy = card.cloneNode(true);
      for (const drawn of copy.querySelectorAll("[data-drawn]")) {
        drawn.removeAttribute("data-drawn");
        drawn.querySelector(":scope > svg")?.remove();
      }
      list.append(copy);
    }
  }

  /** Tell the visitor when a trip lands in the basket, with a link to it. */
  static watchBasket() {
    const count = document.getElementById("basket-count");
    let last = Number(count.textContent) || 0;
    new MutationObserver(() => {
      const now = Number(count.textContent) || 0;
      if (now > last) Views.toast(`Added to your basket (${now} ${now === 1 ? "trip" : "trips"}).`, "#basket", "View basket");
      last = now;
    }).observe(count, { childList: true, characterData: true, subtree: true });
  }

  /**
   * Show a short message at the bottom of the screen for a few seconds.
   *
   * :param text: the message
   * :param href: where its link goes
   * :param label: the link's text
   */
  static toast(text, href, label) {
    let box = document.getElementById("toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "toast";
      box.className = "toast";
      box.setAttribute("role", "status");
      document.body.append(box);
    }
    box.replaceChildren(document.createTextNode(text + " "));
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    box.append(link);
    box.classList.add("on");
    clearTimeout(Views.toastTimer);
    Views.toastTimer = setTimeout(() => box.classList.remove("on"), 5000);
  }
}

Views.start();
