import assert from 'node:assert/strict';
import test from 'node:test';
import { MAC_SIDEBAR_WIDTH, macStickerPanelHeight, macWindowLayout } from '../src/lib/macWindowLayout';

test('large iPad, iPhone and web widths never activate the Mac shell', () => {
  for (const width of [320, 390, 1024, 1440, 2560]) {
    assert.deepEqual(macWindowLayout(false,width), {
      sidebar:false, sidebarInset:0, mobileKeyboardGestures:true, explicitMessageActions:false,
    });
  }
});

test('a Mac keeps click actions and opt-out from touch keyboard gestures at every width', () => {
  for (const width of [320, 919, 920, 1440, NaN, Infinity]) {
    const state=macWindowLayout(true,width);
    const wide=Number.isFinite(width)&&width>=920;
    assert.equal(state.sidebar,wide);
    assert.equal(state.sidebarInset,wide?MAC_SIDEBAR_WIDTH:0);
    assert.equal(state.explicitMessageActions,true);
    assert.equal(state.mobileKeyboardGestures,false);
  }
});

test('the Mac sticker panel is bounded by window height and independent of keyboard frames', () => {
  assert.equal(macStickerPanelHeight(360),165);
  assert.equal(macStickerPanelHeight(700),322);
  assert.equal(macStickerPanelHeight(1080),385);
  assert.equal(macStickerPanelHeight(NaN),0);
});
