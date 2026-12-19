/* COM-001: presentation-only Faultline finisher accents on the retained rig.
 * The resolver supplies the current authoritative swing. This module never
 * owns attacks, timing, movement, damage, input, progression or storage.
 */
(function installFinisherPresentation(factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else WC.finisherPresentation = api;
})(function createFinisherPresentation() {
  'use strict';
  const BONE_COUNT = 19, ANGLE_COUNT = BONE_COUNT * 3;
  const WINDUP = 1, CONTACT = 2;
  const finite = Number.isFinite;
  const smooth = value => value * value * (3 - 2 * value);

  function pulse(progress, peak) {
    if (progress <= 0 || progress >= 1) return 0;
    return progress < peak ? smooth(progress / peak) : 1 - smooth((progress - peak) / (1 - peak));
  }

  // Caller owns this retained buffer. It is cleared even for invalid/stale
  // input, so a previous hit cannot survive an ineligible rendering frame.
  function sampleInto(swing, now, angles) {
    if (!angles || angles.length !== ANGLE_COUNT) throw new RangeError('Finisher angles require 19 bones × 3 axes.');
    angles.fill(0);
    if (!swing || swing.action !== 'basic' || swing.hero !== 0 || swing.step !== 2 ||
        !Number.isSafeInteger(swing.id) || swing.id <= 0 ||
        swing.cancelled || swing.paused || swing.dead || swing.cleared || swing.guarding ||
        !finite(now) || !finite(swing.started) || !finite(swing.at) || !finite(swing.until) ||
        swing.at <= swing.started || swing.until <= swing.at ||
        now < swing.started || now >= swing.until) return 0;

    if (now < swing.at && swing.hit !== true) {
      const weight = pulse((now - swing.started) / (swing.at - swing.started), .65);
      if (!weight) return 0;
      // A compact shoulder draw-back and torso coil, without moving the hips
      // or changing the base animation's foot plant or root displacement.
      angles[1 * 3] = -.06 * weight;
      angles[1 * 3 + 1] = -.08 * weight;
      angles[2 * 3] = -.12 * weight;
      angles[2 * 3 + 1] = -.22 * weight;
      angles[3 * 3] = .05 * weight;
      angles[3 * 3 + 1] = .10 * weight;
      angles[4 * 3] = -.18 * weight;
      angles[4 * 3 + 2] = .10 * weight;
      angles[5 * 3] = -.12 * weight;
      angles[7 * 3] = -.25 * weight;
      angles[7 * 3 + 2] = -.10 * weight;
      angles[8 * 3] = -.20 * weight;
      return WINDUP;
    }

    // `hit` only means the contact phase ran. Only the authoritative enemy
    // target count enables this small, short accent. Props and sites do not.
    if (swing.hit !== true || !Number.isInteger(swing.confirmedHits) || swing.confirmedHits <= 0) return 0;
    const contactDuration = Math.min(.135, swing.until - swing.at);
    const weight = pulse((now - swing.at) / contactDuration, .26);
    if (!weight) return 0;
    angles[1 * 3] = .045 * weight;
    angles[2 * 3] = .12 * weight;
    angles[2 * 3 + 1] = .10 * weight;
    angles[3 * 3] = -.05 * weight;
    angles[4 * 3] = .18 * weight;
    angles[4 * 3 + 2] = -.06 * weight;
    angles[5 * 3] = -.08 * weight;
    angles[7 * 3] = .24 * weight;
    angles[7 * 3 + 2] = .06 * weight;
    angles[8 * 3] = -.10 * weight;
    return CONTACT;
  }

  // Left-compose a local-axis XYZ delta with the sampled base quaternion.
  // A single caller-owned four-float scratch buffer serves every bone.
  // The renderer must store its unmodified base pose before calling this;
  // otherwise a later transition could blend in historical contact accents.
  function composeInto(angles, bone, x, y, z, w, out) {
    const offset = bone * 3, ax = angles[offset], ay = angles[offset + 1], az = angles[offset + 2];
    if (!ax && !ay && !az) {
      out[0] = x; out[1] = y; out[2] = z; out[3] = w;
      return out;
    }
    const sx = Math.sin(ax * .5), cx = Math.cos(ax * .5);
    const sy = Math.sin(ay * .5), cy = Math.cos(ay * .5);
    const sz = Math.sin(az * .5), cz = Math.cos(az * .5);
    const dx = sx * cy * cz - cx * sy * sz;
    const dy = cx * sy * cz + sx * cy * sz;
    const dz = cx * cy * sz - sx * sy * cz;
    const dw = cx * cy * cz + sx * sy * sz;
    const ox = dw * x + dx * w + dy * z - dz * y;
    const oy = dw * y - dx * z + dy * w + dz * x;
    const oz = dw * z + dx * y - dy * x + dz * w;
    const ow = dw * w - dx * x - dy * y - dz * z;
    const inverse = 1 / (Math.hypot(ox, oy, oz, ow) || 1);
    out[0] = ox * inverse; out[1] = oy * inverse; out[2] = oz * inverse; out[3] = ow * inverse;
    return out;
  }

  return Object.freeze({BONE_COUNT, ANGLE_COUNT, WINDUP, CONTACT, sampleInto, composeInto});
});
