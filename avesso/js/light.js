// Avesso: the light. Outside it is always the last hour of the afternoon; inside it is night and the sea glows.
export const GLSL_LIGHT = `
uniform vec3 uCam, uSun, uCenter, uLamp; uniform float uNight, uMoon, uLampOn, uFog, uRad;
const vec3 GOLD = vec3(1., .60, .26), ROSE = vec3(.92, .33, .36), LILAC = vec3(.34, .30, .72), DEEP = vec3(.025, .085, .30);
float sq(float x) { return x * x; }
float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// sky of the planet: the horizon drops as we climb, and the blue gives way to space
vec3 daySky(vec3 r) {
  vec3 o = uCam - uCenter; float l = length(o), h = max(l - uRad, .5); vec3 up = o / l; float dip = -sqrt(1. - sq(uRad / (uRad + h))), e = clamp((dot(r, up) - dip) / (1. - dip), 0., 1.), thin = exp(-h * .026);
  float s = max(dot(r, uSun), 0.); float side = .5 + .5 * dot(normalize(r - up * dot(r, up) + 1e-4), normalize(uSun - up * dot(uSun, up)));
  vec3 c = mix(mix(ROSE * .80, GOLD * 1.02, side * side), mix(LILAC, ROSE, side * .85), smoothstep(.0, .20, e)); c = mix(c, LILAC * vec3(.62, 1.02, 1.10), smoothstep(.12, .38, e)); c = mix(c, DEEP * 1.6, smoothstep(.26, .85, e)); c = mix(DEEP * .32, c, mix(exp(-e * 7.) * .9, 1., thin));
  return c + GOLD * (pow(s, 9.) * .22 + pow(s, 80.) * .42) * mix(.55, 1., thin);
}
// inside: dark blue air, a pale heart in the middle of the world
vec3 nightAir(vec3 o, vec3 r, float far) {
  vec3 k = uCenter - o; float t = clamp(dot(k, r), 0., far), d = length(k - r * t); vec3 c = vec3(.020, .030, .105);
  c += vec3(.10, .13, .42) * exp(-d * d / 1500.) * .34 + vec3(.36, .22, .62) * exp(-d * d / 260.) * .20; return c + uMoon * (vec3(1., .86, .64) * (exp(-d * d / 420.) * .26 + exp(-d * d / 2400.) * .09));
}
vec3 haze(vec3 c, vec3 p) {
  vec3 v = p - uCam; float l = length(v); vec3 r = v / l; float up = dot(r, normalize(uCam - uCenter));
  vec3 a = daySky(normalize(r + normalize(uCam - uCenter) * max(0., .02 - up))), b = nightAir(uCam, r, l);
  float fa = 1. - exp(-l * .0040 * uFog), fb = 1. - exp(-l * .0030 * uFog); return mix(mix(c, a, fa), c * (1. - fb) + b * mix(fb, 1., .35), uNight);
}
// everything solid: warm key, blue shade, brushed terminator, the raft's lamp, the moon
vec3 shade(vec3 k, vec3 n, vec3 p, float glow, float grain) {
  vec3 v = normalize(uCam - p), up = normalize(p - uCenter) * mix(1., -1., step(.5, uNight)); float l = dot(n, uSun) * .5 + .5, t = smoothstep(.40, .74, l + (grain - .5) * .20), sky = dot(n, up) * .5 + .5, rim = pow(1. - max(dot(n, v), 0.), 3.);
  vec3 day = k * (mix(vec3(.26, .22, .50), vec3(1.34, .84, .52), t) + vec3(.13, .18, .32) * sky) + rim * mix(vec3(.30, .28, .52), vec3(1.2, .62, .36), t) * .34;
  vec3 m = uCenter - p; float ml = max(dot(n, m / length(m)), 0.); vec3 night = k * (vec3(.040, .058, .15) + vec3(.05, .16, .24) * (1. - sky) + vec3(.08, .09, .26) * ml + uMoon * vec3(.72, .66, .60) * smoothstep(0., .8, ml + (grain - .5) * .15)) + rim * vec3(.06, .17, .30) * (.6 + uMoon);
  vec3 q = uLamp - p; float d = length(q); vec3 lamp = k * vec3(1.5, .80, .34) * uLampOn * (max(dot(n, q / d), 0.) * .8 + .2) * 9. / (3. + d * d);
  return mix(day, night, uNight) + lamp * mix(.25, 1., uNight) + glow * k * mix(.35, 3.4, uNight);
}
`;
