/**
 * Fixed allocation size for the food InstancedMeshes: the total number of grid
 * cells. Eating a dot empties a cell but never changes the grid dimensions, so
 * this value is stable for the whole level and the mesh `args` never change —
 * which is what stops the InstancedMesh from being recreated on every dot.
 */
export const foodBufferCapacity = (layout: number[][]): number =>
  layout.length * (layout[0]?.length ?? 0);
