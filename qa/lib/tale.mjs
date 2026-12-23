// Opening and leaving a tale the way a reader does, shared by the tales' checks: from its book in
// the library to the reader's page, and back.

/** The books of the library, in the catalogue's order: 0 Ti Kannot, 1 Mila, 2 the calabash tree. */
export const BOOKS = "[data-tale] .album";

/** Loads the library; `lang` is the site's language, the one a book opens in. */
export async function goLibrary(p, site, lang = "gcf") {
  await p.addInitScript((value) => {
    if (!localStorage.getItem("pyebwa:lang")) localStorage.setItem("pyebwa:lang", value);
  }, lang);
  await p.goto(new URL("/contes/", site).href);
  await p.waitForSelector(BOOKS);
  // The built page stands before its script: a press must meet the listeners.
  await p.waitForLoadState("load");
}

/** Waits until the book just read has closed on its shelf. */
export const bookClosed = (p, timeout = 6000) =>
  p.waitForFunction(
    () => document.readyState === "complete" && !document.querySelector(".livre-ouvert, .retour"),
    null,
    { timeout },
  );

/** Waits until the reader is back in the library, the book closed. */
export async function inLibrary(p, timeout = 10000) {
  await p.waitForURL((url) => url.pathname === "/contes/", { timeout });
  await p.waitForSelector(BOOKS);
  await bookClosed(p);
}

/** The tale whose book has the focus, or what else has it. */
export const focusedTale = (p) =>
  p.evaluate(() => {
    const el = document.activeElement;
    return el?.closest("[data-tale]")?.dataset.tale ?? el?.tagName ?? null;
  });

/** Opens the reader straight on a tale: for a page whose clock is held, where no opening plays. */
export const readerUrl = (site, id, lang = "gcf") =>
  new URL(`/lire/?conte=${id}&lire=${lang}`, site).href;
