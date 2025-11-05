import * as FileSystem from 'expo-file-system';
import { tripsAPI } from './api';
import { executeWrite } from '../config/database';
import { downloadTilesForBoundingBox, BoundingBox } from '../utils/mapTileDownloader';

function computeBoundingBox(points: Array<{ lat: number; lng: number }>): BoundingBox {
	let north = -90, south = 90, east = -180, west = 180;
	for (const p of points) {
		north = Math.max(north, p.lat);
		south = Math.min(south, p.lat);
		east = Math.max(east, p.lng);
		west = Math.min(west, p.lng);
	}
	// pad ~10%
	const latPad = (north - south) * 0.1 || 0.05;
	const lngPad = (east - west) * 0.1 || 0.05;
	return { north: north + latPad, south: south - latPad, east: east + lngPad, west: west - lngPad };
}

export async function downloadOfflinePack(tripId: string) {
	const { id, name, map_image_url, checkpoints, route_polyline, gallery, guide_text, offline_advisory } = await tripsAPI.offlinePack(tripId);

	// Prepare directories
	const rootDir = `${FileSystem.documentDirectory}offline_packs/${tripId}/`;
	await FileSystem.makeDirectoryAsync(rootDir, { intermediates: true }).catch(() => {});

	// Download map image
	let mapImagePath: string | null = null;
	if (map_image_url) {
		const fileName = map_image_url.split('/').pop() || `${tripId}-map.jpg`;
		mapImagePath = `${rootDir}${fileName}`;
		try {
			await FileSystem.downloadAsync(map_image_url, mapImagePath);
		} catch (_) {
			mapImagePath = null;
		}
	}

	// Download gallery images
	const galleryPaths: string[] = [];
	for (const url of gallery || []) {
		try {
			const fileName = url.split('/').pop() || `${Math.random().toString(36).slice(2)}.jpg`;
			const dest = `${rootDir}${fileName}`;
			await FileSystem.downloadAsync(url, dest);
			galleryPaths.push(dest);
		} catch (_) {}
	}

	// Download map tiles around the route
	if (Array.isArray(route_polyline) && route_polyline.length > 1) {
		const bbox = computeBoundingBox(route_polyline);
		await downloadTilesForBoundingBox(tripId, bbox, 12, 15);
	}

	// Persist to SQLite
	await executeWrite(
		`INSERT OR REPLACE INTO offline_packs 
		 (id, trip_id, name, version, map_image_path, start_lat, start_lng, end_lat, end_lng,
		  path_coordinates, tips, waypoints, gallery_paths, guide_text, offline_advisory, pack_size_bytes, downloaded_at, checksum)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		[
			id, tripId, name, '1.0.0', mapImagePath,
			route_polyline?.[0]?.lat || null,
			route_polyline?.[0]?.lng || route_polyline?.[0]?.lon || null,
			route_polyline?.[route_polyline.length - 1]?.lat || null,
			route_polyline?.[route_polyline.length - 1]?.lng || route_polyline?.[route_polyline.length - 1]?.lon || null,
			JSON.stringify(route_polyline || []),
			JSON.stringify([]),
			JSON.stringify(checkpoints || []),
			JSON.stringify(galleryPaths),
			guide_text || null,
			offline_advisory || null,
			0,
			Date.now(),
			`checksum-${tripId}`,
		]
	);

	return { id: tripId, path: rootDir };
}
