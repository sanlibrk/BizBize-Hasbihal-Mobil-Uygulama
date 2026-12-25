import test from 'node:test';
import assert from 'node:assert/strict';
import {initialPhotoZoom,pinchPhotoZoom,clampPhotoZoom} from '../src/lib/androidPhotoZoom';
test('Android full-screen photo pinch matches native scale bounds and preserves panning range',()=>{
  const size={width:300,height:500};
  assert.deepEqual(pinchPhotoZoom(initialPhotoZoom,3,1000,-1000,size),{scale:3,x:300,y:-500});
  assert.deepEqual(pinchPhotoZoom(initialPhotoZoom,8,0,0,size),{scale:4,x:0,y:0});
  assert.deepEqual(pinchPhotoZoom({scale:2,x:10,y:20},.1,0,0,size),initialPhotoZoom);
  assert.deepEqual(clampPhotoZoom({scale:NaN,x:Infinity,y:NaN},size),initialPhotoZoom);
});
