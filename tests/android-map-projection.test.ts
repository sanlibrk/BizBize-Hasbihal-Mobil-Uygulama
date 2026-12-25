import test from 'node:test';
import assert from 'node:assert/strict';
import {coordinateAt,worldPixel,viewportPosition,viewportTiles} from '../src/lib/androidMapProjection';
test('Android map coordinates round-trip accurately',()=>{
  for(const latitude of [-80,0,37.16,80])for(const longitude of [-179,0,38.98,179]){
    const p=worldPixel({latitude,longitude},14);
    const result=coordinateAt(p.x,p.y,14);
    assert.ok(Math.abs(result.latitude-latitude)<1e-7);
    assert.ok(Math.abs(result.longitude-longitude)<1e-7);
  }
});
test('Android map centers and wraps markers across antimeridian',()=>{
  assert.deepEqual(viewportPosition({latitude:0,longitude:0},{latitude:0,longitude:0},12,400,600),{x:200,y:300});
  const p=viewportPosition({latitude:0,longitude:-179.9},{latitude:0,longitude:179.9},5,400,600);
  assert.ok(p.x>200&&p.x<210);
});
test('Android map asks only for visible valid tiles',()=>{
  const tiles=viewportTiles({latitude:0,longitude:179.99},12,392,760);
  assert.ok(tiles.length>0&&tiles.length<=15);
  assert.ok(tiles.every(t=>/^https:\/\/tile\.openstreetmap\.org\/12\/\d+\/\d+\.png$/.test(t.url)));
  assert.deepEqual(viewportTiles({latitude:0,longitude:0},12,0,0),[]);
});
