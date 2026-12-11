/** Push an actor out of nearby tree trunks (within 6u) without blocking projectiles. */
export function resolveTreeCollisions(treeSpots, actor) {
  if (!treeSpots?.length || !actor) return;
  let ax = actor.x;
  let az = actor.z;
  const ar = actor.radius ?? 0.8;

  for (let i = 0; i < treeSpots.length; i++) {
    const t = treeSpots[i];
    const dx = ax - t[0];
    const dz = az - t[1];
    if (dx > 6 || dx < -6 || dz > 6 || dz < -6) continue;

    const distSq = dx * dx + dz * dz;
    const minDist = ar + (t[3] ?? 0.5);
    if (distSq < minDist * minDist && distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      ax = t[0] + (dx / dist) * minDist;
      az = t[1] + (dz / dist) * minDist;
      actor.x = ax;
      actor.z = az;
      if (actor.group) {
        actor.group.position.x = ax;
        actor.group.position.z = az;
      }
    }
  }
}

export const resolveRockCollisions = resolveTreeCollisions;
