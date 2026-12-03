import type { MouseEvent } from "react";

const INTERACTIVE = "button, a, input, select, textarea, label";

/**
 * Click handler for a whole table row that opens its details. Clicks on buttons,
 * inputs and links inside the row keep their own behaviour.
 */
export const rowClick = (open: () => void) => (e: MouseEvent<HTMLElement>) => {
  if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
  if (window.getSelection()?.toString()) return; // let people select text without navigating
  open();
};

export const clickableRow = "cursor-pointer hover:bg-orange-50/60";
