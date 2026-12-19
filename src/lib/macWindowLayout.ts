export const MAC_SIDEBAR_WIDTH = 176;

export function macWindowLayout(runsOnMac: boolean, windowWidth: number) {
  const sidebar = runsOnMac && Number.isFinite(windowWidth) && windowWidth >= 920;
  return {
    sidebar,
    sidebarInset: sidebar ? MAC_SIDEBAR_WIDTH : 0,
    // Keyboard focus stays in the input during mouse/trackpad scrolling on Mac.
    mobileKeyboardGestures: !runsOnMac,
    explicitMessageActions: runsOnMac,
  };
}

export function macStickerPanelHeight(windowHeight: number): number {
  const height = Number.isFinite(windowHeight) ? Math.max(0, windowHeight) : 0;
  return Math.min(385, Math.floor(height * 0.46));
}
