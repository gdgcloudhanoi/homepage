"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/** The address of the page before, to tell a navigation from the first page of a document. */
let shown: string | undefined;

/** Everything on a page but the cookie banner, as high as the window at least. */
export function PageFrame({ children }: { children: React.ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Next keeps the pages a visitor has left in the document, hidden and with their ids. A link to
  // #main or #register would lead to the first of them. So a page has its ids only while it shows.
  useLayoutEffect(() => {
    const page = frame.current;
    if (!page) return;
    for (const element of page.querySelectorAll<HTMLElement>("[data-hidden-id]")) {
      element.id = element.dataset.hiddenId!;
      delete element.dataset.hiddenId;
    }
    return () => {
      for (const element of page.querySelectorAll<HTMLElement>("[id]")) {
        element.dataset.hiddenId = element.id;
        element.removeAttribute("id");
      }
    };
  }, []);

  // The link that was followed is gone, and Tab would go on from where it was in the document: in
  // the footer, or out of the page. It starts at the top instead, as in a new document.
  useEffect(() => {
    const isNavigation = shown !== undefined && shown !== pathname;
    shown = pathname;
    const page = frame.current;
    if (!isNavigation || !page || location.hash) return;
    // The photo viewer takes the focus by itself, and gives it back to a photo. A link that has just
    // been hidden still has it at this moment.
    const active = document.activeElement;
    if (active && active !== document.body && active.checkVisibility()) return;
    page.tabIndex = -1;
    page.focus({ preventScroll: true });
    page.blur();
    page.removeAttribute("tabindex");
  }, [pathname]);

  // The browser adds an entry to the history for a link to #main or #register, and Next knows nothing
  // of it: going back to it later would change the address and leave the other page on the screen.
  // Setting the same address again makes Next save its state there.
  useEffect(() => {
    const adopt = ({ state }: PopStateEvent) => {
      if (state === null) history.replaceState(null, "", location.href);
    };
    addEventListener("popstate", adopt);
    return () => removeEventListener("popstate", adopt);
  }, []);

  return (
    // On paper, browsers lay out the pages of a flex column wrongly: its last rows cover others.
    <div ref={frame} className="flex min-h-svh flex-col print:block">
      {children}
    </div>
  );
}
