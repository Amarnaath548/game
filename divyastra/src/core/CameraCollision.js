const MAX_CHECK_DIST_SQ = 14 * 14;
const TREE_SEG_SKIP_DIST_SQ = 3 * 3;
const MARGIN = 0.5;

function testCircle(cx, cz, r, px, pz, vx, vz, segLenSq, segLen, bestT, maxSegDistSq) {
  const ox = cx - px;
  const oz = cz - pz;
  const distPlayerSq = ox * ox + oz * oz;
  if (distPlayerSq > MAX_CHECK_DIST_SQ) return bestT;

  const tClosest = (ox * vx + oz * vz) / segLenSq;
  const tClamped = tClosest < 0 ? 0 : (tClosest > 1 ? 1 : tClosest);
  const nearX = ox - tClamped * vx;
  const nearZ = oz - tClamped * vz;
  const nearDistSq = nearX * nearX + nearZ * nearZ;
  if (maxSegDistSq > 0 && nearDistSq > maxSegDistSq) return bestT;
  if (nearDistSq > r * r) return bestT;

  const linePerpX = ox - tClosest * vx;
  const linePerpZ = oz - tClosest * vz;
  const linePerpSq = linePerpX * linePerpX + linePerpZ * linePerpZ;
  const halfChord = Math.sqrt(Math.max(0, r * r - linePerpSq)) / segLen;
  const tHit = Math.max(0, tClosest - halfChord);
  return tHit < bestT ? tHit : bestT;
}

export function resolveCameraDistance(map, playerPos, desiredPos, minDist = 2.6) {
  if (!map || !playerPos || !desiredPos) return 1;

  const px = playerPos.x;
  const pz = playerPos.z;
  const vx = desiredPos.x - px;
  const vz = desiredPos.z - pz;
  const segLenSq = vx * vx + vz * vz;
  if (segLenSq < 1e-6) return 1;

  const segLen = Math.sqrt(segLenSq);
  const minFrac = Math.min(1, minDist / segLen);
  let bestT = 1;

  const obstacles = map.obstacles;
  if (obstacles) {
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      bestT = testCircle(ob.x, ob.z, ob.radius, px, pz, vx, vz, segLenSq, segLen, bestT, 0);
    }
  }

  const groups = map.treeOcclusionGroups;
  if (groups) {
    for (let g = 0; g < groups.length; g++) {
      const grp = groups[g];
      const count = grp.count;
      const xs = grp.xs;
      const zs = grp.zs;
      const sxs = grp.sxs;
      for (let i = 0; i < count; i++) {
        bestT = testCircle(xs[i], zs[i], 0.6 * sxs[i], px, pz, vx, vz, segLenSq, segLen, bestT, TREE_SEG_SKIP_DIST_SQ);
      }
    }
  }

  if (bestT >= 1) return 1;
  return Math.max(minFrac, bestT - MARGIN / segLen);
}
