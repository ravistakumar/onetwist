// Numbers from the real world, in centimetres. Each one says where it comes from.
// A "260" is 2 inches wide and 60 inches long when full: Demaine, Demaine and Hart, "Computational Balloon Twisting" (2008), section 2.
export const FULL = 152;
export const WIDE = 5;
// Flat out of the bag, a 260Q is 29 to 30 cm long, according to a shop listing.
export const FLAT = 30;
// Estimate: how much of the round part is used up by one twist.
export const NECK = 1;
// The flat end has to take the air that every twist pushes along. Balloon HQ's twisting guides leave 4 inches for a dog with
// 9 twists, 8 for a poodle with 13, 8 for a deer with 14 and 6 for a squirrel with 13. That is 1.1 to 1.6 cm for each twist.
export const FLAT_PER_TWIST = 1.1;
export const FLAT_LEAST = 7;
// Estimates. Half-inch bubbles are the smallest in those guides, and an ear twist usually takes 1 inch.
export const SHORTEST = 1.3;
export const EAR = [2.5, 7];
export const LOOP = 12;

// How far to pump up one balloon, and how much of it stays flat.
export function pump(lengths) {
  const twists = Math.max(0, lengths.length - 1), round = lengths.reduce((a, b) => a + b, 0) + twists * NECK;
  const flat = ((FULL - round) / FULL) * FLAT, need = Math.max(FLAT_LEAST, twists * FLAT_PER_TWIST);
  const most = FULL * (1 - need / FLAT) - twists * NECK; // the longest that all bubbles together can be
  return { twists, round, flat, need, most, fits: flat >= need - 1e-9, spare: Math.max(1.5, flat - twists * FLAT_PER_TWIST) };
}

// How thick a bubble is, estimated from photos. Short ones are balls, long ones reach the full width, and folded ones are
// thinner, because a tube that is bent into a small ring has no room for its full width.
export const thick = (cm, loop) => (!loop ? Math.min(2.45, 1 + 0.2 * cm) : cm < LOOP ? 1 + 0.08 * cm : Math.min(2.45, cm / 7));
