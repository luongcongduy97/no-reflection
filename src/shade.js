// The boat in the light of its own lantern: one depth picture taken from the flame, every frame, because the lantern swings.
import * as THREE from 'three';
import { LAMP } from './surfaces.js';
const S = 1024, BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
export function makeShade(geo) {
  const rt = new THREE.WebGLRenderTarget(S, S, { depthTexture: new THREE.DepthTexture(S, S, THREE.UnsignedIntType) }), d = rt.depthTexture; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  const cam = new THREE.PerspectiveCamera(134, 1, .3, 12), sc = new THREE.Scene(), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })), at = new THREE.Vector3(); m.matrixAutoUpdate = false; m.frustumCulled = false; sc.add(m); LAMP.tLs.value = d;
  return { on: true, draw(renderer, boat, lamp) {
    const use = this.on && lamp.level > .01; LAMP.uLk.value = this.on ? 1 : 0; if (!use) return; m.matrix.copy(boat.g.matrixWorld); m.matrixWorldNeedsUpdate = true;
    cam.position.set(lamp.x, lamp.y, lamp.z); cam.up.set(0, 1, 0); cam.lookAt(at.set(-.35, .95, .15).applyMatrix4(boat.g.matrixWorld)); cam.updateMatrixWorld(); LAMP.uLm.value.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam);
  } };
}
