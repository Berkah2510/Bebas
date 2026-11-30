// The charted sea: six named ports, their trade lanes and the deep-water zones where raiders
// prowl. Geometry is generated once from the seed; nothing here draws or moves a ship.
import { PORTS, ROUTES, WORLD } from './config.js';

export function createWorld(random) {
  const ports = PORTS.map((port, index) => ({
    ...port,
    id: index,
    px: port.x * WORLD.width,
    py: port.y * WORLD.height,
    discovered: index === 0,
    radius: 124 + random() * 26,
    palmSeeds: Array.from({ length: 6 }, () => random()),
  }));
  const routes = ROUTES.map(([a, b]) => ({ a, b }));
  const zones = [
    { x: WORLD.width * 0.38, y: WORLD.height * 0.48, radius: 470 },
    { x: WORLD.width * 0.68, y: WORLD.height * 0.44, radius: 440 },
    { x: WORLD.width * 0.55, y: WORLD.height * 0.85, radius: 380 },
  ];
  const state = {
    ports,
    routes,
    zones,
    width: WORLD.width,
    height: WORLD.height,
    start: { x: ports[0].px + 240, y: ports[0].py + 150 },
  };
  return { state };
}
