/**
 * Shared placement clearance check for rocks, agaves, pots, and ground scatter props
 * against map.treeSpots and rock locations.
 */
export function isSpotClearOfTreesAndRocks(map, x, z, radius = 0.8, opts = {}) {
  const {
    checkTrees = true, checkTrunkOnly = false, checkRocks = true,
    useRockRadius = false, extraSpots = null, extraMinDist = 1.2
  } = opts;
  if ((checkTrees || checkTrunkOnly) && map.treeSpots?.length) {
    for (const t of map.treeSpots) {
      const dist = Math.hypot(x - t[0], z - t[1]);
      if (checkTrees && dist < Math.max(t[2] ?? 0, t[3] ?? 0) + radius + 0.8) return false;
      if (checkTrunkOnly && dist < (t[3] ?? 0.5) + radius + 0.2) return false;
    }
  }
  if (checkRocks && map.rockSpots?.length) {
    for (const rk of map.rockSpots) {
      const minD = useRockRadius ? Math.max(1.2, (rk.sc ?? 1) * 0.9 + radius) : 1.2;
      if (Math.hypot(x - rk.x, z - rk.z) < minD) return false;
    }
  }
  if (extraSpots?.length) {
    for (const sp of extraSpots) {
      const sx = sp.x ?? sp[0], sz = sp.z ?? sp[1];
      if (Math.hypot(x - sx, z - sz) < extraMinDist) return false;
    }
  }
  return true;
}
