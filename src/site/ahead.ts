import { isPhone } from "../shared/gesture.ts";
import { taleRoute } from "./sections.ts";

/** The list the build writes beside a tale's page: every file its reader will ask for (vite.config.ts). */
export const AHEAD_FILE = "fichiers.json";

/**
 * The files this device will ask for: the large painted sheets come in a smartphone's size too
 * (`name.phone-hash.webp` beside `name-hash.webp`), and only one of the two is ever used.
 */
export function forDevice(files: readonly string[], phone: boolean): string[] {
  const sheet = (file: string): string | undefined => /([^/]+)\.phone-[^/]+$/.exec(file)?.[1];
  const halved = new Set(files.map(sheet).filter((name) => name !== undefined));
  return files.filter((file) => {
    if (sheet(file) !== undefined) return phone;
    const name = /([^/]+)-[\w-]{8}\.webp$/.exec(file)?.[1];
    return !(phone && name !== undefined && halved.has(name));
  });
}

/**
 * Has the browser fetch a tale's files while its book opens, so that the reader's page finds them
 * in the cache. They are only fetched: nothing of a world runs on the site's pages. A file that
 * fails is simply asked for again later. In dev there is no list.
 */
export async function fetchAhead(id: string, signal: AbortSignal): Promise<void> {
  try {
    const answer = await fetch(`${taleRoute(id)}${AHEAD_FILE}`, { signal });
    if (!answer.ok) return;
    const files = forDevice((await answer.json()) as string[], isPhone());
    const link = document.createElement("link");
    // A prefetch goes on from one page to the next; Safari only knows the plain request.
    const lasting = link.relList?.supports?.("prefetch") ?? false;
    for (const href of files) {
      if (signal.aborted) return;
      if (lasting)
        document.head.append(
          Object.assign(document.createElement("link"), { rel: "prefetch", href }),
        );
      else void fetch(href, { signal, priority: "low" }).catch(() => undefined);
    }
  } catch {
    // Aborted, or no list: the reader's page asks for its files itself.
  }
}
