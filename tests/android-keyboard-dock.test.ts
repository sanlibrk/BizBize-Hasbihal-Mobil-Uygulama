import test from 'node:test';
import assert from 'node:assert/strict';
import {androidKeyboardDock} from '../src/lib/androidKeyboardDock';
test('actual Android IME height is reserved when edge-to-edge does not resize the root',()=>{
  assert.deepEqual(androidKeyboardDock(300,276,24,840,840,66,1),{paddingBottom:276,navigationProgress:1});
});
test('Android IME dock subtracts full and partial platform resize instead of double counting',()=>{
  assert.equal(androidKeyboardDock(300,276,24,840,564,66,1).paddingBottom,0);
  assert.equal(androidKeyboardDock(300,276,24,840,740,66,1).paddingBottom,176);
});
test('fallback Android keyboard insets and navigation actually restore',()=>{
  assert.deepEqual(androidKeyboardDock(0,276,24,840,840,66,0),{paddingBottom:276,navigationProgress:1});
  assert.deepEqual(androidKeyboardDock(0,0,24,840,840,66,0),{paddingBottom:66,navigationProgress:0});
});
