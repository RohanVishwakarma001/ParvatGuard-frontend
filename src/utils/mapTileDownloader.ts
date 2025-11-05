import * as FileSystem from 'expo-file-system';

// Convert lat/lng to XYZ tile at zoom
function latLngToTile(lat: number, lng: number, zoom: number) {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(
    (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n
  );
  return { x, y };
}

export type BoundingBox = { north: number; south: number; east: number; west: number };

export async function downloadTilesForBoundingBox(
  trekId: string,
  bbox: BoundingBox,
  minZoom = 12,
  maxZoom = 15
) {
  const rootDir = `${FileSystem.documentDirectory}offline_packs/${trekId}/map_tiles/`;
  await FileSystem.makeDirectoryAsync(rootDir, { intermediates: true }).catch(() => {});

  let count = 0;
  for (let z = minZoom; z <= maxZoom; z++) {
    const nw = latLngToTile(bbox.north, bbox.west, z);
    const se = latLngToTile(bbox.south, bbox.east, z);

    for (let x = nw.x; x <= se.x; x++) {
      for (let y = nw.y; y <= se.y; y++) {
        const url = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
        const dir = `${rootDir}${z}/${x}/`;
        const file = `${dir}${y}.png`;
        // Ensure directory exists
        await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
        try {
          await FileSystem.downloadAsync(url, file);
          count++;
        } catch (_) {
          // Skip failed tiles
        }
      }
    }
  }

  return { tileCount: count, path: rootDir };
}


