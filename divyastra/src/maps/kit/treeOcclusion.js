import * as THREE from 'three';

const _dummy = new THREE.Object3D();

export function registerTreeMesh(map, mesh, items) {
  if (!map || !mesh || !items?.length) return;
  if (!map.treeOcclusionGroups) map.treeOcclusionGroups = [];
  const count = items.length;
  const xs = new Float32Array(count);
  const zs = new Float32Array(count);
  const axs = new Float32Array(count);
  const azs = new Float32Array(count);
  const baseYs = new Float32Array(count);
  const sxs = new Float32Array(count);
  const sys = new Float32Array(count);
  const szs = new Float32Array(count);
  const rxs = new Float32Array(count);
  const rys = new Float32Array(count);
  const rzs = new Float32Array(count);
  const currentH = new Float32Array(count);
  const targetH = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const it = items[i];
    xs[i] = it.x;
    zs[i] = it.z;
    axs[i] = it.ax ?? it.x;
    azs[i] = it.az ?? it.z;
    baseYs[i] = it.baseY ?? 0;
    sxs[i] = it.sx;
    sys[i] = it.sy;
    szs[i] = it.sz;
    rxs[i] = it.rx || 0;
    rys[i] = it.ry || 0;
    rzs[i] = it.rz || 0;
    currentH[i] = 1.0;
    targetH[i] = 1.0;
  }

  map.treeOcclusionGroups.push({
    mesh, count, xs, zs, axs, azs, baseYs, sxs, sys, szs, rxs, rys, rzs, currentH, targetH
  });
}

export function updateTreeOcclusion(map, playerPos, cameraPos, dt = 0.016) {
  if (!map?.treeOcclusionGroups || !playerPos || !cameraPos) return;

  map._treeFrame = (map._treeFrame || 0) + 1;
  const checkDist = (map._treeFrame % 2 === 0);

  const px = playerPos.x;
  const pz = playerPos.z;
  const vx = cameraPos.x - px;
  const vz = cameraPos.z - pz;
  const chase = !!map.chaseCamera;
  const segLenSq = vx * vx + vz * vz;
  const invSegLenSq = segLenSq > 1e-6 ? 1 / segLenSq : 0;
  const groups = map.treeOcclusionGroups;
  const lerpSpeed = Math.min(1.0, dt * 10);

  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g];
    const count = grp.count;
    const xs = grp.xs;
    const zs = grp.zs;
    const axs = grp.axs;
    const azs = grp.azs;
    const baseYs = grp.baseYs;
    const sxs = grp.sxs;
    const sys = grp.sys;
    const szs = grp.szs;
    const rxs = grp.rxs;
    const rys = grp.rys;
    const rzs = grp.rzs;
    const currentH = grp.currentH;
    const targetH = grp.targetH;
    const mesh = grp.mesh;
    let needsUpdate = false;

    for (let i = 0; i < count; i++) {
      if (checkDist) {
        const dx = axs[i] - px;
        const dz = azs[i] - pz;
        if (chase) {
          // Canopy radius is roughly 5x the trunk scale (roots and lobes reach further): flatten trees the camera sits under,
          // and trees whose canopy crosses the camera->hero line.
          const cdx = axs[i] - cameraPos.x;
          const cdz = azs[i] - cameraPos.z;
          const underR = 6.5 * sxs[i] + 2.5;
          // Chase camera sits at tree-top height, so squashing a canopy still leaves it in front of the lens: shrink it away.
          if (cdx * cdx + cdz * cdz < underR * underR) {
            targetH[i] = 0.04;
          } else {
            const t = (dx * vx + dz * vz) * invSegLenSq;
            if (t >= 0.05 && t <= 1.0) {
              const perpX = dx - t * vx;
              const perpZ = dz - t * vz;
              const maxD = 3.5 * sxs[i] + 1.5;
              targetH[i] = (perpX * perpX + perpZ * perpZ < maxD * maxD) ? 0.04 : 1.0;
            } else {
              targetH[i] = 1.0;
            }
          }
        } else {
          const distSq = dx * dx + dz * dz;
          if (distSq <= 64 && (dx * vx + dz * vz) > 0) {
            targetH[i] = 0.3;
          } else {
            targetH[i] = 1.0;
          }
        }
      }

      const cur = currentH[i];
      const tgt = targetH[i];
      if (Math.abs(cur - tgt) > 0.001) {
        let next = cur + (tgt - cur) * lerpSpeed;
        if (Math.abs(next - tgt) < 0.005) next = tgt;
        currentH[i] = next;

        _dummy.position.set(xs[i], baseYs[i] * next, zs[i]);
        _dummy.rotation.set(rxs[i], rys[i], rzs[i]);
        _dummy.scale.set(sxs[i], sys[i] * next, szs[i]);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        needsUpdate = true;
      }
    }

    if (needsUpdate) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
