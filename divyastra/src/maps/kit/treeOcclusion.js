export function registerTreeMesh(map, mesh, items) {
  if (!map || !mesh || !items?.length) return;
  if (!map.treeOcclusionGroups) map.treeOcclusionGroups = [];
  const count = items.length;
  const xs = new Float32Array(count);
  const zs = new Float32Array(count);
  const sxs = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const it = items[i];
    xs[i] = it.x;
    zs[i] = it.z;
    sxs[i] = it.sx;
  }

  map.treeOcclusionGroups.push({ count, xs, zs, sxs });
}

export function updateTreeOcclusion(map, playerPos, cameraPos) {
  if (!map || map.qualityTier === 'LOW' || !playerPos || !cameraPos) return;
  if (map.treeFadeCamPos) map.treeFadeCamPos.value.copy(cameraPos);
  if (map.treeFadePlayerPos) {
    map.treeFadePlayerPos.value.set(playerPos.x, playerPos.y + 1.2, playerPos.z);
  }
}
