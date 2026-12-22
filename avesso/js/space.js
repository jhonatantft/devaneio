// Avesso: the bend that turns the world inside out.
// The planet is never modeled twice. Everything is placed once, on the outside of a globe, and passes through a special
// conformal map around the point under the raft: with bend 0 it is a planet, halfway it is an endless plane, and at
// -1/R the sea closes overhead and we are inside. The map keeps angles, so shapes survive, only their size changes.
import * as THREE from '../../shared/three.module.js';
import { R, V, tangent } from './base.js';
const M4 = THREE.Matrix4;
export const GLSL_WARP = `
uniform mat4 uA; uniform float uB;
vec3 local(vec3 x) { return (uA * vec4(x, 1.)).xyz; }
vec3 bend(vec3 q, out float d) { float s = dot(q, q); d = 1. - 2. * uB * q.y + uB * uB * s; return (q - vec3(0., uB * s, 0.)) / d; }
vec3 warp(vec3 x, out float d) { return bend(local(x), d); }
vec3 turn(vec3 x, vec3 n) { vec3 q = local(x); n = mat3(uA) * n; float d, qn = dot(q, n); vec3 p = bend(q, d); return normalize(n - vec3(0., 2. * uB * qn, 0.) + 2. * p * (uB * n.y - uB * uB * qn)); }
vec3 unwarp(vec3 p) { float s = dot(p, p), d = 1. + 2. * uB * p.y + uB * uB * s; vec3 q = (p + vec3(0., uB * s, 0.)) / d; return transpose(mat3(uA)) * (q - uA[3].xyz); }
`;
const bend = (q, b, out) => { const s = q.lengthSq(), d = 1 - 2 * b * q.y + b * b * s; out.set(q.x, q.y - b * s, q.z).divideScalar(d); return d; };

export function createSpace() {
  const S = { A: new M4(), Ai: new M4(), b: 0, turned: 0, hollow: false, center: new V(0, -R, 0), sky: new V(0, 1e5, 0), rad: R }, q = new V(), n = new V(), p = new V();
  // stands the local frame on direction u, with "forward" along +z
  S.stand = (u, forward) => { const f = tangent(u, forward), r = new V().crossVectors(u, f), c = u.clone().multiplyScalar(R); S.Ai.makeBasis(r, u, f).setPosition(c); S.A.copy(S.Ai).invert(); };
  S.map = (x, out) => { q.copy(x).applyMatrix4(S.A); return bend(q, S.b, out); };                                    // planet → what we see; returns 1/scale
  S.unmap = (y, out) => { bend(y, -S.b, out); return out.applyMatrix4(S.Ai); };                                        // and back
  S.mapVec = (x, v, out) => { q.copy(x).applyMatrix4(S.A); n.copy(v).transformDirection(S.A); bend(q, S.b, p); const qn = q.dot(n), k = 2 * (S.b * n.y - S.b * S.b * qn); return out.set(n.x + p.x * k, n.y - 2 * S.b * qn + p.y * k, n.z + p.z * k).normalize(); };
  S.up = (y, out) => { out.subVectors(y, S.center); if (S.hollow) out.negate(); return out.normalize(); };
  S.height = y => { const d = y.distanceTo(S.center) - R; return S.hollow ? -d : d; };
  S.at = (u, h, out) => { const x = out.copy(u).multiplyScalar(S.hollow ? R * R / (R - h) : R + h); S.map(x, out); return out; };   // point at height h over direction u, in the settled worlds
  // the globe seen at turn t is a sphere of radius rad around center; at exactly half it is a plane
  S.set = t => { S.turned = t; S.b = -t / R; S.hollow = t > .5; let k = 1 - 2 * t; if (Math.abs(k) < .004) k = S.hollow ? -.004 : .004; S.center.set(0, -R / k, 0); S.rad = R / Math.abs(k); S.sky.set(0, R / Math.max(t, 1e-3), 0); };   // sky: where infinity lands
  // Moves the local frame to direction u and returns the rigid motion that takes the old view to the new one.
  const F = m => { const a = new V(), e = new V(), k = new V(), o = new V(), u = m.u, x = u.clone().multiplyScalar(R); S.map(x, o); S.mapVec(x, m.r, a); S.mapVec(x, u, e); S.mapVec(x, m.f, k); return new M4().makeBasis(a, e, k).setPosition(o); };
  S.move = (u, forward) => { const f = tangent(u, forward), m = { u: u.clone(), f, r: new V().crossVectors(u, f) }, old = F(m); S.stand(u, f); return F(m).multiply(old.invert()); };
  return S;
}
