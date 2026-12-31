/**
 * One trading card as a solid object, about 5 by 7 units: a rounded slab, a foil
 * background that shifts with the viewing angle, a raised frame, and the figure
 * standing off the surface in relief.
 */
import * as THREE from 'three';
import type { CardLayers } from '$lib/tcg';

export const CARD_WIDTH = 5;
export const CARD_HEIGHT = 7;
/** The faces are drawn on a sheet this many pixels wide and high. */
const SHEET_W = 900;
const SHEET_H = 1260;
const THICKNESS = 0.07;
const CORNER = 0.25;
/** How far a figure's highest point stands off the card. */
const RELIEF = 0.62;

export interface CardModel {
	group: THREE.Group;
	/** Loads the full rules onto the reverse, in place of the printed back. */
	showRules(): Promise<void>;
	dispose(): void;
}

const loader = new THREE.TextureLoader();

export async function loadTexture(url: string, anisotropy = 8): Promise<THREE.Texture> {
	const texture = await loader.loadAsync(url);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = anisotropy;
	return texture;
}

function roundedRect(width: number, height: number, radius: number): THREE.Shape {
	const x = width / 2;
	const y = height / 2;
	const shape = new THREE.Shape();
	shape.moveTo(-x + radius, -y);
	shape.lineTo(x - radius, -y);
	shape.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0, false);
	shape.lineTo(x, y - radius);
	shape.absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false);
	shape.lineTo(-x + radius, y);
	shape.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false);
	shape.lineTo(-x, -y + radius);
	shape.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5, false);
	return shape;
}

/** A rounded card face whose UVs run from 0 to 1 across the card. */
function faceGeometry(): THREE.ShapeGeometry {
	const geometry = new THREE.ShapeGeometry(roundedRect(CARD_WIDTH, CARD_HEIGHT, CORNER), 10);
	const position = geometry.attributes.position;
	const uv = geometry.attributes.uv;
	for (let i = 0; i < position.count; i++) {
		uv.setXY(i, position.getX(i) / CARD_WIDTH + 0.5, position.getY(i) / CARD_HEIGHT + 0.5);
	}
	return geometry;
}

const shared = {
	face: faceGeometry(),
	body: new THREE.ExtrudeGeometry(roundedRect(CARD_WIDTH, CARD_HEIGHT, CORNER), {
		depth: THICKNESS,
		bevelEnabled: false,
		curveSegments: 10
	}).translate(0, 0, -THICKNESS / 2)
};

/** A flat strip of the frame sheet between two heights, given in sheet pixels from the top. */
function frameStrip(top: number, bottom: number): THREE.PlaneGeometry {
	const height = ((bottom - top) / SHEET_H) * CARD_HEIGHT;
	const geometry = new THREE.PlaneGeometry(CARD_WIDTH, height);
	geometry.translate(0, CARD_HEIGHT / 2 - (top / SHEET_H) * CARD_HEIGHT - height / 2, 0);
	const uv = geometry.attributes.uv;
	for (let i = 0; i < uv.count; i++) {
		uv.setY(i, uv.getY(i) > 0.5 ? 1 - top / SHEET_H : 1 - bottom / SHEET_H);
	}
	return geometry;
}

function readHeights(image: HTMLImageElement): (u: number, v: number) => number {
	const canvas = document.createElement('canvas');
	canvas.width = image.width;
	canvas.height = image.height;
	const context = canvas.getContext('2d', { willReadFrequently: true })!;
	context.drawImage(image, 0, 0);
	const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
	const at = (x: number, y: number) =>
		data[(Math.min(height - 1, y) * width + Math.min(width - 1, x)) * 4] / 255;
	return (u, v) => {
		const x = u * (width - 1);
		const y = v * (height - 1);
		const x0 = Math.floor(x);
		const y0 = Math.floor(y);
		const top = THREE.MathUtils.lerp(at(x0, y0), at(x0 + 1, y0), x - x0);
		const bottom = THREE.MathUtils.lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), x - x0);
		return THREE.MathUtils.lerp(top, bottom, y - y0);
	};
}

/** The figure pressed out of the card by its height map. It sinks behind the name plate. */
function reliefGeometry(layers: CardLayers, heights: HTMLImageElement): THREE.PlaneGeometry {
	const [x, y, w, h] = layers.figureBox;
	const unit = CARD_WIDTH / SHEET_W;
	const segments = 72;
	const geometry = new THREE.PlaneGeometry(w * unit, h * unit, segments, segments);
	const height = readHeights(heights);
	const position = geometry.attributes.position;
	const uv = geometry.attributes.uv;
	for (let i = 0; i < position.count; i++) {
		const v = 1 - uv.getY(i);
		const sheetY = y + v * h;
		const clear = THREE.MathUtils.smoothstep(layers.split - sheetY, -10, 260);
		position.setZ(i, 0.05 + height(uv.getX(i), v) * RELIEF * (0.06 + 0.94 * clear));
	}
	geometry.translate((x + w / 2 - SHEET_W / 2) * unit, (SHEET_H / 2 - y - h / 2) * unit, 0);
	geometry.computeVertexNormals();
	return geometry;
}

/**
 * The foil background. The art sits a little below the surface, so it slides as the
 * card turns; the figure drops a soft shadow on it; and light splits into colour on
 * the pale rays, with flecks that catch it one at a time.
 */
function foilMaterial(
	field: THREE.Texture,
	figure: THREE.Texture,
	layers: CardLayers
): THREE.MeshPhysicalMaterial {
	const [x, y, w, h] = layers.figureBox;
	const uniforms = {
		uFigure: { value: figure },
		uFigureRect: {
			value: new THREE.Vector4(x / SHEET_W, 1 - (y + h) / SHEET_H, w / SHEET_W, h / SHEET_H)
		},
		uFoil: { value: layers.holo ? 1 : 0.35 }
	};
	const material = new THREE.MeshPhysicalMaterial({
		map: field,
		roughness: 0.38,
		metalness: 0.25,
		clearcoat: 0.8,
		clearcoatRoughness: 0.18
	});
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vToEye;')
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				vToEye = transpose(mat3(modelMatrix)) * (cameraPosition - (modelMatrix * vec4(transformed, 1.0)).xyz);`
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec3 vToEye;
				uniform float uFoil;
				uniform sampler2D uFigure;
				uniform vec4 uFigureRect;
				vec3 foilHue(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }
				vec2 foilHash(vec2 p) {
					p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
					return fract(sin(p) * 43758.5453);
				}`
			)
			.replace(
				'#include <map_fragment>',
				`vec3 eye = normalize(vToEye);
				vec2 tilt = eye.xy / max(eye.z, 0.35);
				vec2 cardUv = vMapUv;
				vec2 sunk = (cardUv - 0.5) * 0.93 + 0.5 - tilt * vec2(0.05, 0.036);
				vec3 art = texture2D(map, clamp(sunk, 0.004, 0.996)).rgb;
				vec2 shadowUv = (cardUv - tilt * 0.03 + vec2(-0.012, 0.016) - uFigureRect.xy) / uFigureRect.zw;
				float inside = step(0.0, shadowUv.x) * step(shadowUv.x, 1.0) * step(0.0, shadowUv.y) * step(shadowUv.y, 1.0);
				art *= 1.0 - 0.6 * inside * texture2D(uFigure, shadowUv, 4.5).a;
				float pale = smoothstep(0.03, 0.42, dot(art, vec3(0.3, 0.59, 0.11)));
				float sweep = dot(cardUv, vec2(0.9, 1.3)) + dot(tilt, vec2(1.5, -1.9));
				float band = pow(0.5 + 0.5 * sin(sweep * 5.0), 3.0);
				vec3 rainbow = foilHue(sweep * 0.9);
				vec2 cell = floor(cardUv * vec2(95.0, 133.0));
				vec2 rnd = foilHash(cell);
				float fleck = pow(max(0.0, 1.0 - length(tilt * 1.3 - (rnd - 0.5) * 2.2)), 22.0) * step(0.62, rnd.y);
				fleck *= 1.0 - smoothstep(0.2, 0.5, length(fract(cardUv * vec2(95.0, 133.0)) - 0.5));
				diffuseColor.rgb = art;
				vec3 foilLight = (rainbow * band * pale * 0.42 + (rainbow * 0.5 + 0.5) * fleck * 1.4) * uFoil;`
			)
			.replace(
				'#include <emissivemap_fragment>',
				'#include <emissivemap_fragment>\ntotalEmissiveRadiance += foilLight;'
			);
	};
	return material;
}

/** `field` and `back` are shared between cards, so the caller disposes of them. */
export async function createCard(
	layers: CardLayers,
	field: THREE.Texture,
	back: THREE.Texture
): Promise<CardModel> {
	const [frame, figure, heights] = await Promise.all([
		loadTexture(layers.frame),
		loadTexture(layers.figure),
		new THREE.ImageLoader().loadAsync(layers.height)
	]);
	let rules: THREE.Texture | null = null;
	let disposed = false;
	const group = new THREE.Group();
	const foil = foilMaterial(field, figure, layers);

	// Cut-out layers are alpha tested and smoothed by the canvas's own antialiasing,
	// so cards can overlap each other without being sorted.
	const print = new THREE.MeshPhysicalMaterial({
		map: frame,
		alphaTest: 0.5,
		alphaToCoverage: true,
		roughness: 0.45,
		clearcoat: 0.5,
		clearcoatRoughness: 0.25
	});
	const skin = new THREE.MeshPhysicalMaterial({
		map: figure,
		alphaTest: 0.5,
		alphaToCoverage: true,
		roughness: 0.5,
		clearcoat: 0.35,
		clearcoatRoughness: 0.3,
		side: THREE.DoubleSide
	});
	const edge = new THREE.MeshStandardMaterial({ color: 0xd8cfbc, roughness: 0.8 });
	const reverse = new THREE.MeshPhysicalMaterial({ map: back, roughness: 0.4, clearcoat: 0.6 });

	const top = new THREE.Mesh(frameStrip(0, layers.split), print);
	const bottom = new THREE.Mesh(frameStrip(layers.split, SHEET_H), print);
	const face = new THREE.Mesh(shared.face, foil);
	const behind = new THREE.Mesh(shared.face, reverse);
	const relief = new THREE.Mesh(reliefGeometry(layers, heights), skin);
	face.position.z = THICKNESS / 2 + 0.002;
	top.position.z = THICKNESS / 2 + 0.014;
	relief.position.z = THICKNESS / 2;
	bottom.position.z = THICKNESS / 2 + 0.09;
	behind.position.z = -THICKNESS / 2 - 0.002;
	behind.rotation.y = Math.PI;
	group.add(new THREE.Mesh(shared.body, edge), face, top, relief, bottom, behind);

	return {
		group,
		async showRules() {
			const texture = await loadTexture(layers.rules, 16);
			if (disposed) {
				texture.dispose();
				return;
			}
			rules = texture;
			reverse.map = texture;
		},
		dispose() {
			disposed = true;
			for (const mesh of [top, bottom, relief]) mesh.geometry.dispose();
			for (const item of [foil, print, skin, edge, reverse, frame, figure, rules]) item?.dispose();
		}
	};
}
