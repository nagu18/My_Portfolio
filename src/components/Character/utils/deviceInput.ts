// iPadOS can identify itself as macOS when requesting desktop websites.
export function isMobileOrTablet() {
  const { userAgent, platform, maxTouchPoints } = navigator;
  return /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(userAgent)
    || (platform === "MacIntel" && maxTouchPoints > 1)
    || (maxTouchPoints > 0 && window.matchMedia("(pointer: coarse) and (hover: none)").matches);
}
