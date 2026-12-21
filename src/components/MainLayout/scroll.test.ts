import { describe, expect, it, vi } from "vitest";
import { getNextTabBarState, scrollWindowToTop, TabBarScrollAction } from "./scroll";

describe("getNextTabBarState", () => {
  it("keeps the tab bar visible near the top", () => {
    expect(getNextTabBarState({ currentY: 4, lastY: 40, isVisible: false })).toBe(TabBarScrollAction.Show);
  });

  it("hides the tab bar after a meaningful downward scroll", () => {
    expect(getNextTabBarState({ currentY: 120, lastY: 80, isVisible: true })).toBe(TabBarScrollAction.Hide);
  });

  it("shows the tab bar after a meaningful upward scroll", () => {
    expect(getNextTabBarState({ currentY: 80, lastY: 120, isVisible: false })).toBe(TabBarScrollAction.Show);
  });

  it("keeps the current state for small scroll jitter", () => {
    expect(getNextTabBarState({ currentY: 86, lastY: 80, isVisible: true })).toBe(TabBarScrollAction.Keep);
    expect(getNextTabBarState({ currentY: 74, lastY: 80, isVisible: false })).toBe(TabBarScrollAction.Keep);
  });
});

describe("scrollWindowToTop", () => {
  it("scrolls the window to the top immediately", () => {
    const scrollTo = vi.fn();

    scrollWindowToTop({ scrollTo });

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
