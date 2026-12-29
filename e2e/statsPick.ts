import { expect, type Page } from "./test";

/** GT-147: the names a box of the Stats window shows now ("team", "player", "out", "opp"). */
export const choices = (page: Page, box: string) => page.getByTestId(`stats-${box}-option`).allTextContents();

/** Picks `name` in a box of the Stats window: `typed` (else the name) is typed, then its line is clicked. */
export async function pickIn(page: Page, box: string, name: string, typed = name) {
  const input = page.getByTestId(`stats-${box}`);
  await input.click();
  await input.fill(typed);
  await page.getByTestId(`stats-${box}-option`).filter({ hasText: name }).first().click();
  await expect(page.getByTestId(`stats-${box}-list`)).toHaveCount(0);
  await expect(input).toHaveValue(name);
}
