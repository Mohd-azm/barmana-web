import { expect, type Page } from "@playwright/test";

export async function expectProjectWebsiteActionsInsideCards(page: Page) {
  const links = page.locator(".project-listing-card > .project-website-link");
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    const usable = await link.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const card = element
        .closest(".project-listing-card")!
        .getBoundingClientRect();
      const hit = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2,
      );
      return (
        box.top >= card.top &&
        box.bottom <= card.bottom &&
        box.left >= card.left &&
        box.right <= card.right &&
        Boolean(hit && element.contains(hit))
      );
    });
    expect(
      usable,
      "The complete website action must fit inside its card and be hit-testable",
    ).toBe(true);
    const detailLink = link
      .locator("..")
      .locator(".project-listing-card__link");
    await detailLink.press("Tab");
    await expect(link).toBeFocused();
    await link.evaluate((element) => (element as HTMLElement).blur());
  }
}
