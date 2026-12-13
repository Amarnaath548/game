const MAX_CHECK_DIST_SQ = 14 * 14;
const TREE_SEG_SKIP_DIST_SQ = 3 * 3;
const PIVOT_Y = 1.5;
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

function testSolidCircle(cx, cz, r, px, pz, vx, vz, segLenSq, segLen, bestT) {
  const ox = cx - px;
  const oz = cz - pz;
  const maxCheck = 14 + r;
  if (ox * ox + oz * oz > maxCheck * maxCheck) return bestT;

  const tClosest = (ox * vx + oz * vz) / segLenSq;
  const tClamped = tClosest < 0 ? 0 : (tClosest > 1 ? 1 : tClosest);
  const nearX = ox - tClamped * vx;
  const nearZ = oz - tClamped * vz;
  if (nearX * nearX + nearZ * nearZ > r * r) return bestT;

  const lx = ox - tClosest * vx;
  const lz = oz - tClosest * vz;
  const halfChord = Math.sqrt(Math.max(0, r * r - (lx * lx + lz * lz))) / segLen;
  const tEnter = tClosest - halfChord;
  const tExit = tClosest + halfChord;
  if (tExit <= 0) return bestT;
  if (tEnter < 0 && tClosest < 0) return bestT;
  const tHit = tEnter > 0 ? tEnter : 0;
  return tHit < bestT ? tHit : bestT;
}

function testCanopySphere(cx, cy, cz, r, px, py, pz, vx, vy, vz, segLenSq, segLen, bestT, rayBlock) {
  if (r <= 0.1) return bestT;
  const ox = cx - px;
  const oy = cy - py;
  const oz = cz - pz;
  const maxCheck = 14 + r;
  if (ox * ox + oz * oz > maxCheck * maxCheck) return bestT;

  if (!rayBlock) {
    const ex = ox - vx;
    const ey = oy - vy;
    const ez = oz - vz;
    if (ex * ex + ey * ey + ez * ez > r * r) return bestT;
  }

  const tClosest = (ox * vx + oy * vy + oz * vz) / segLenSq;
  const tClamped = tClosest < 0 ? 0 : (tClosest > 1 ? 1 : tClosest);
  const nearX = ox - tClamped * vx;
  const nearY = oy - tClamped * vy;
  const nearZ = oz - tClamped * vz;
  if (nearX * nearX + nearY * nearY + nearZ * nearZ > r * r) return bestT;

  const lx = ox - tClosest * vx;
  const ly = oy - tClosest * vy;
  const lz = oz - tClosest * vz;
  const halfChord = Math.sqrt(Math.max(0, r * r - (lx * lx + ly * ly + lz * lz))) / segLen;
  const tHit = Math.max(0, tClosest - halfChord);
  return tHit < bestT ? tHit : bestT;
}

export function resolveCameraDistance(map, playerPos, desiredPos, minDist = 2.6) {
  if (!map || !playerPos || !desiredPos) return 1;

  const px = playerPos.x;
  const py = (playerPos.y ?? 0) + PIVOT_Y;
  const pz = playerPos.z;
  const vx = desiredPos.x - px;
  const vy = desiredPos.y - py;
  const vz = desiredPos.z - pz;
  const segLenSq = vx * vx + vz * vz;
  if (segLenSq < 1e-6) return 1;

  const isLow = map.qualityTier === 'LOW';
  const effMinDist = isLow ? Math.min(minDist, 2.5) : minDist;
  const segLen = Math.sqrt(segLenSq);
  const segLenSq3 = segLenSq + vy * vy;
  const segLen3 = Math.sqrt(segLenSq3);
  const minFrac = Math.min(1, effMinDist / segLen);
  let bestT = 1;
  let solidBestT = 1;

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
      const {
        count, xs, zs, sxs, sys, canopyRadiusFactor, canopyYFactor,
        trunkRadiusFactor = 0.6, solidTrunk = false
      } = grp;
      for (let i = 0; i < count; i++) {
        if (solidTrunk) {
          solidBestT = testSolidCircle(
            xs[i], zs[i], trunkRadiusFactor * sxs[i] + MARGIN,
            px, pz, vx, vz, segLenSq, segLen, solidBestT
          );
        } else {
          bestT = testCircle(xs[i], zs[i], trunkRadiusFactor * sxs[i], px, pz, vx, vz, segLenSq, segLen, bestT, TREE_SEG_SKIP_DIST_SQ);
        }
        if (canopyRadiusFactor > 0) {
          const sx = sxs[i];
          const sy = sys ? sys[i] : sx;
          bestT = testCanopySphere(
            xs[i], canopyYFactor * sy, zs[i], canopyRadiusFactor * sx,
            px, py, pz, vx, vy, vz, segLenSq3, segLen3, bestT, isLow
          );
        }
      }
    }
  }

  let finalT = bestT < 1 ? Math.max(minFrac, bestT - MARGIN / segLen) : 1;
  if (solidBestT < finalT) finalT = solidBestT;
  return finalT;
}
