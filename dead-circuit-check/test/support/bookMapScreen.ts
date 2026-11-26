// Reads the rung and the Strip of a rendered screen, for the book-map tests. Pure DOM reads.

export interface ContactRead {
  readonly label: string;
  readonly value: string | undefined;
  readonly closed: boolean;
}

export const rungEl = (): HTMLElement => document.querySelector<HTMLElement>(".tr-rung")!;
export const slotEl = (): HTMLElement => document.querySelector<HTMLElement>(".book-map-slot")!;

/** Every contact of the rung, in order, with the shape it is drawn in now. */
export function rungContacts(): ContactRead[] {
  return [...document.querySelectorAll<HTMLElement>("ol[data-rung] > li.tr-step")].map((li) => {
    const second = li.children[1] as HTMLElement;
    return {
      label: li.firstElementChild!.textContent ?? "",
      value: second.classList.contains("tr-badge") ? undefined : (second.textContent ?? undefined),
      closed: li.querySelector("svg.tr-contact")!.getAttribute("data-shape") === "closed",
    };
  });
}

/** Every marker of the Strip, in order. */
export function stripMarkers(): ContactRead[] {
  return [...document.querySelectorAll<HTMLElement>(".bm-marker")].map((m) => ({
    label: m.querySelector(".bm-marker-label")!.textContent ?? "",
    value: m.querySelector(".bm-marker-value")?.textContent ?? undefined,
    closed: m.getAttribute("data-lit") === "true",
  }));
}
