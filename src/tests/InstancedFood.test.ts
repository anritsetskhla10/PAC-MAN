import { describe, it, expect } from 'vitest';
import { foodBufferCapacity } from '../components/Game/3D/Food/foodBuffer';
import { LEVEL_MAPS } from '../utils/constants';
import { TileType } from '../types';

describe('foodBufferCapacity (InstancedFood allocation)', () => {
  it('equals the total number of grid cells', () => {
    const map = LEVEL_MAPS[0];
    expect(foodBufferCapacity(map)).toBe(map.length * map[0].length);
  });

  it('stays constant when a dot is eaten, so the mesh is never reallocated', () => {
    const map = LEVEL_MAPS[0].map((row) => [...row]);
    const before = foodBufferCapacity(map);

    // Simulate eating a dot: empty the first FOOD cell.
    let emptied = false;
    for (let z = 0; z < map.length && !emptied; z++) {
      for (let x = 0; x < map[z].length; x++) {
        if (map[z][x] === TileType.FOOD) {
          map[z][x] = TileType.EMPTY;
          emptied = true;
          break;
        }
      }
    }

    expect(emptied).toBe(true);
    expect(foodBufferCapacity(map)).toBe(before);
  });
});
