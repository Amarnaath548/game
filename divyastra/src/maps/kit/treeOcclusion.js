export function registerTreeMesh(map, mesh, items, meta = null) {
  if (!map || !mesh || !items?.length) return;
  if (!map.treeOcclusionGroups) map.treeOcclusionGroups = [];
  const geo = mesh.geometry;
  if (geo && !geo.boundingBox) geo.computeBoundingBox();
  const box = geo?.boundingBox;
  const width = meta?.width ?? (box ? Math.max(box.max.x - box.min.x, box.max.z - box.min.z) : 4);
  const height = meta?.height ?? (box ? Math.max(2, box.max.y - box.min.y) : 8);

  const count = items.length;
  const xs = new Float32Array(count);
  const zs = new Float32Array(count);
  const sxs = new Float32Array(count);
  const sys = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const it = items[i];
    xs[i] = it.x;
    zs[i] = it.z;
    sxs[i] = it.sx;
    sys[i] = it.sy ?? it.sx;
  }

  const isBanyan = meta?.name === 'banyan' || meta?.name === 'banyan_snow';
  map.treeOcclusionGroups.push({
    count,
    xs,
    zs,
    sxs,
    sys,
    trunkRadiusFactor: isBanyan ? (meta?.collisionRadius ?? 1.35) : 0.6,
    solidTrunk: isBanyan,
    canopyRadiusFactor: (width * 0.5) * 0.85,
    canopyYFactor: height * 0.65
  });
}

export function updateTreeOcclusion(map, playerPos, cameraPos) {
  if (!map || map.qualityTier === 'LOW' || !playerPos || !cameraPos) return;
  if (map.treeFadeCamPos) map.treeFadeCamPos.value.copy(cameraPos);
  if (map.treeFadePlayerPos) {
    map.treeFadePlayerPos.value.set(playerPos.x, playerPos.y + 1.2, playerPos.z);
  }
}
