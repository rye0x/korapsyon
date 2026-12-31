/** A sealed foil pack: two bulging sheets, crimped at both ends, with a strip that tears off the top. */
import * as THREE from 'three';

export const PACK_WIDTH = 5.6;
export const PACK_HEIGHT = 8.96;
/** The crimped strip's share of the wrapper art. */
const CRIMP = 112 / 1440;
const TEAR_Y = PACK_HEIGHT * (0.5 - CRIMP);

export interface PackModel {
	group: THREE.Group;
	/** The part that comes off. */
	strip: THREE.Group;
	/** Peels the strip from left to right, from 0 to 1. */
	peel(progress: number): void;
	dispose(): void;
}

function bulge(x: number, y: number): number {
	const across = Math.sqrt(Math.max(0, 1 - Math.abs((2 * x) / PACK_WIDTH) ** 3));
	const along = Math.sqrt(Math.max(0, 1 - Math.abs(y / TEAR_Y) ** 5));
	const creases =
		0.03 * Math.sin(x * 3.1 + y * 1.7) * Math.sin(y * 2.3 - x) + 0.015 * Math.sin(x * 7 - y * 5);
	const ribs = Math.abs(y) > TEAR_Y ? 0.022 * Math.sin(x * 34) : 0;
	return 0.03 + across * along * (0.55 + creases) + ribs;
}

/** One sheet of the pack between two heights. `side` is 1 for the front and -1 for the back. */
function sheet(bottom: number, top: number, rows: number, side: 1 | -1): THREE.BufferGeometry {
	const geometry = new THREE.PlaneGeometry(PACK_WIDTH, top - bottom, 120, rows);
	geometry.translate(0, (top + bottom) / 2, 0);
	const position = geometry.attributes.position;
	const uv = geometry.attributes.uv;
	for (let i = 0; i < position.count; i++) {
		const x = position.getX(i);
		const y = position.getY(i);
		// A torn edge is never straight.
		const torn = Math.abs(y - TEAR_Y) < 1e-4 ? 0.05 * Math.sin(x * 9) + 0.03 * Math.sin(x * 23) : 0;
		position.setXYZ(i, x * side, y + torn, bulge(x, y) * side);
		uv.setXY(i, x / PACK_WIDTH + 0.5, (y + torn) / PACK_HEIGHT + 0.5);
	}
	geometry.computeVertexNormals();
	return geometry;
}

export function createPack(art: THREE.Texture): PackModel {
	const foil = new THREE.MeshPhysicalMaterial({
		map: art,
		metalness: 0.6,
		roughness: 0.3,
		clearcoat: 0.5,
		clearcoatRoughness: 0.2,
		side: THREE.DoubleSide
	});
	const half = PACK_HEIGHT / 2;
	const group = new THREE.Group();
	const strip = new THREE.Group();
	const stripSheets = [sheet(TEAR_Y, half, 6, 1), sheet(TEAR_Y, half, 6, -1)];
	const bodySheets = [sheet(-half, TEAR_Y, 70, 1), sheet(-half, TEAR_Y, 70, -1)];
	for (const geometry of stripSheets) strip.add(new THREE.Mesh(geometry, foil));
	for (const geometry of bodySheets) group.add(new THREE.Mesh(geometry, foil));
	group.add(strip);

	const flat = stripSheets.map((geometry) => geometry.attributes.position.clone());

	return {
		group,
		strip,
		peel(progress) {
			const edge = THREE.MathUtils.lerp(-PACK_WIDTH / 2, PACK_WIDTH / 2, progress);
			stripSheets.forEach((geometry, n) => {
				const position = geometry.attributes.position;
				for (let i = 0; i < position.count; i++) {
					const x = flat[n].getX(i);
					const free = progress > 0 ? Math.max(0, edge - x) : 0;
					// The loose end curls up and toward the viewer.
					position.setXYZ(
						i,
						x + 0.06 * free * free,
						flat[n].getY(i) + 0.13 * free ** 1.5,
						flat[n].getZ(i) + 0.26 * free ** 1.4
					);
				}
				position.needsUpdate = true;
				geometry.computeVertexNormals();
			});
		},
		dispose() {
			for (const geometry of [...stripSheets, ...bodySheets]) geometry.dispose();
			foil.dispose();
			art.dispose();
		}
	};
}
