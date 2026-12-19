import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraPinch } from '../src/lib/cameraPinch';

const point=(identifier:string,pageX:number,pageY=0)=>({identifier,pageX,pageY});
test('two fingers apart increase camera zoom and coming closer reverses it',()=>{
  const start=cameraPinch(undefined,[point('a',20),point('b',60)]);
  assert.equal(start.delta,0);
  const apart=cameraPinch(start.pinch,[point('a',20),point('b',100)]);
  assert.equal(apart.delta,.25);
  const together=cameraPinch(apart.pinch,[point('b',60),point('a',20)]);
  assert.equal(together.delta,-.25);
});
test('one or extra fingers, changed touch pair and invalid samples do not jump zoom',()=>{
  const pair=[point('a',0),point('b',40)];
  const {pinch}=cameraPinch(undefined,pair);
  for (const invalid of [pair.slice(0,1),[...pair,point('c',60)],[point('c',90),pair[0]],[point('a',0),point('b',Number.NaN)],[point('a',0),point('b',1)]]) {
    assert.equal(cameraPinch(pinch,invalid).delta,0);
  }
});
