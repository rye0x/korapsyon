/**
 * The title-screen scene: Malacañang on the Pasig at night, in a storm.
 * The palace is a Blender model; the river, storm and lights are live three.js.
 */
import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import palaceModelUrl from '$lib/assets/models/malacanang.glb?url';
import titleModelUrl from '$lib/assets/models/title.glb?url';

export interface PalaceSceneOptions {
	/** Render one frame and stop: for reduced motion. */
	still: boolean;
	/** Phones and slow machines: fewer raindrops, lower resolution. */
	lowPower: boolean;
	/** Stand the KORAPSYON letters behind the palace. */
	title: boolean;
}

export interface PalaceScene {
	/** Settles once the palace model has loaded and the first frame is drawn. */
	ready: Promise<void>;
	/** Pointer position from -0.5 to 0.5 on each axis. */
	setPointer(x: number, y: number): void;
	dispose(): void;
}

/** The model is in metres; this fits it to the scene. */
const PALACE_SCALE = 0.72;
/** Turns the estate so the palace is seen at three-quarters, its right end nearest. */
const ESTATE_TURN = -0.28;

/** The letters stand behind the palace, their feet hidden by its roof. */
const TITLE_Z = -24;
const TITLE_BASE_Y = 14;
/** The title model is exported this wide. */
const TITLE_MODEL_WIDTH = 10;
const TITLE_GLOW = 0.42;

const COLORS = {
	sky: 0x04070c,
	fog: 0x070c12,
	foliage: 0x08120f,
	water: 0x020a0e
};

function box(w: number, h: number, d: number, material: THREE.Material): THREE.Mesh {
	return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function place<T extends THREE.Object3D>(object: T, x: number, y: number, z: number): T {
	object.position.set(x, y, z);
	return object;
}

function makeWaterNormals(size: number): THREE.DataTexture {
	const height = (x: number, y: number): number => {
		const u = (x / size) * Math.PI * 2;
		const v = (y / size) * Math.PI * 2;
		return (
			Math.sin(u * 3 + v * 2) * 0.5 +
			Math.sin(u * 7 - v * 5) * 0.3 +
			Math.sin(u * 13 + v * 11) * 0.2 +
			Math.cos(u * 19 - v * 17) * 0.12
		);
	};
	const data = new Uint8Array(size * size * 4);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const dx = height(x + 1, y) - height(x - 1, y);
			const dy = height(x, y + 1) - height(x, y - 1);
			const n = new THREE.Vector3(-dx * 2, -dy * 2, 1).normalize();
			const i = (y * size + x) * 4;
			data[i] = (n.x * 0.5 + 0.5) * 255;
			data[i + 1] = (n.y * 0.5 + 0.5) * 255;
			data[i + 2] = (n.z * 0.5 + 0.5) * 255;
			data[i + 3] = 255;
		}
	}
	const texture = new THREE.DataTexture(data, size, size);
	texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
	texture.magFilter = THREE.LinearFilter;
	texture.minFilter = THREE.LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.needsUpdate = true;
	return texture;
}

/** A soft round blob on a canvas, for fog and glows. */
function makeSoftTexture(color: string): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 128;
	const ctx = canvas.getContext('2d')!;
	const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
	gradient.addColorStop(0, color);
	gradient.addColorStop(1, 'rgba(0,0,0,0)');
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, 128, 128);
	return new THREE.CanvasTexture(canvas);
}

/** A night sky: black overhead, a faint storm glow along the horizon. */
function makeSkyTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 4;
	canvas.height = 256;
	const ctx = canvas.getContext('2d')!;
	const gradient = ctx.createLinearGradient(0, 0, 0, 256);
	gradient.addColorStop(0, '#020407');
	gradient.addColorStop(0.45, '#08111b');
	gradient.addColorStop(0.62, '#1a2836');
	gradient.addColorStop(0.7, '#24313d');
	gradient.addColorStop(1, '#05090c');
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, 4, 256);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

/** How the materials exported from Blender are tuned for this night scene. */
const MATERIAL_TUNING: Record<
	string,
	{ emissiveIntensity?: number; roughness?: number; weathered?: boolean }
> = {
	plaster: { roughness: 0.82, weathered: true },
	trim: { roughness: 0.7, weathered: true },
	stone: { roughness: 0.9, weathered: true },
	roof: { roughness: 0.45 },
	capiz_cool: { emissiveIntensity: 1.6 },
	capiz_warm: { emissiveIntensity: 1.1 },
	lamp: { emissiveIntensity: 3 },
	red: { emissiveIntensity: 3 }
};

/** Rain stains: dark vertical streaks and blotches, placed by world position so no UVs are needed. */
function addWeathering(material: THREE.MeshStandardMaterial): void {
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vStainPos;')
			.replace(
				'#include <project_vertex>',
				'#include <project_vertex>\nvStainPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec3 vStainPos;
				float stainHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
				float stainNoise(vec2 p) {
					vec2 i = floor(p);
					vec2 f = fract(p);
					f = f * f * (3.0 - 2.0 * f);
					return mix(mix(stainHash(i), stainHash(i + vec2(1.0, 0.0)), f.x),
						mix(stainHash(i + vec2(0.0, 1.0)), stainHash(i + vec2(1.0, 1.0)), f.x), f.y);
				}`
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				float streaks = stainNoise(vec2((vStainPos.x + vStainPos.z) * 1.4, vStainPos.y * 0.09));
				float blotch = stainNoise(vec2(vStainPos.x + vStainPos.z, vStainPos.y) * 0.35);
				float stain = smoothstep(0.45, 0.95, streaks * 0.65 + blotch * 0.45);
				diffuseColor.rgb *= mix(1.0, 0.5, stain);`
			);
	};
}

/**
 * Loads Malacañang, modelled in Blender (tools/blender/palace.py) and exported
 * with one mesh per material. Units are metres; the facade faces +Z.
 */
async function loadPalace(): Promise<{
	group: THREE.Group;
	redWindow: THREE.MeshStandardMaterial | null;
}> {
	const gltf = await new GLTFLoader().loadAsync(palaceModelUrl);
	let redWindow: THREE.MeshStandardMaterial | null = null;
	gltf.scene.traverse((object) => {
		const mesh = object as THREE.Mesh;
		if (!mesh.isMesh) return;
		const material = mesh.material as THREE.MeshStandardMaterial;
		const tuning = MATERIAL_TUNING[material.name];
		if (tuning?.roughness !== undefined) material.roughness = tuning.roughness;
		if (tuning?.emissiveIntensity !== undefined)
			material.emissiveIntensity = tuning.emissiveIntensity;
		if (tuning?.weathered) addWeathering(material);
		if (material.name === 'red') redWindow = material;
	});
	return { group: gltf.scene, redWindow };
}

/** The game's title as solid letters (tools/blender/title.py). They glow a little so they read at night. */
async function loadTitle(): Promise<{
	group: THREE.Group;
	materials: THREE.MeshStandardMaterial[];
}> {
	const gltf = await new GLTFLoader().loadAsync(titleModelUrl);
	const materials: THREE.MeshStandardMaterial[] = [];
	gltf.scene.traverse((object) => {
		const mesh = object as THREE.Mesh;
		if (!mesh.isMesh) return;
		const material = mesh.material as THREE.MeshStandardMaterial;
		// A warm glow on the faces, so the cold storm light leaves them bone, not grey.
		if (material.name === 'title_face') material.emissive.setRGB(0.95, 0.78, 0.54);
		else material.emissive.copy(material.color);
		material.emissiveIntensity = TITLE_GLOW;
		material.userData.base = material.color.clone();
		material.fog = false;
		materials.push(material);
	});
	return { group: gltf.scene, materials };
}

/** Flickers on like an old fluorescent tube, then stays lit. */
function tubeFlicker(seconds: number): number {
	if (seconds > 1.1) return 1;
	if (seconds > 0.75) return 0.85;
	if (seconds > 0.6) return 0.1;
	if (seconds > 0.4) return 0.9;
	if (seconds > 0.2) return 0.05;
	return seconds > 0.08 ? 0.6 : 0;
}

function buildPalm(x: number, z: number, height: number, lean: number): THREE.Group {
	const group = new THREE.Group();
	const material = new THREE.MeshStandardMaterial({
		color: COLORS.foliage,
		roughness: 1,
		side: THREE.DoubleSide
	});
	const curve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(0, 0, 0),
		new THREE.Vector3(lean * 0.3, height * 0.5, 0),
		new THREE.Vector3(lean, height, 0)
	]);
	group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.35, 6), material));
	const leaf = new THREE.Shape();
	leaf.moveTo(0, 0);
	leaf.quadraticCurveTo(0.8, 2.5, 0, 6);
	leaf.quadraticCurveTo(-0.8, 2.5, 0, 0);
	const leafGeometry = new THREE.ShapeGeometry(leaf);
	for (let i = 0; i < 9; i++) {
		const frond = new THREE.Mesh(leafGeometry, material);
		frond.position.set(lean, height, 0);
		frond.rotation.set(-1.1 + (i % 2) * 0.3, (i / 9) * Math.PI * 2, 0, 'YXZ');
		group.add(frond);
	}
	group.position.set(x, -0.2, z);
	return group;
}

/** Rain streaks that fall entirely on the GPU. */
function buildRain(count: number): { mesh: THREE.LineSegments; material: THREE.ShaderMaterial } {
	const offsets = new Float32Array(count * 2 * 3);
	const ends = new Float32Array(count * 2);
	for (let i = 0; i < count; i++) {
		const x = (Math.random() - 0.5) * 160;
		const y = Math.random() * 60;
		const z = -10 + Math.random() * 85;
		for (let e = 0; e < 2; e++) {
			offsets.set([x, y, z], (i * 2 + e) * 3);
			ends[i * 2 + e] = e;
		}
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(offsets, 3));
	geometry.setAttribute('aEnd', new THREE.BufferAttribute(ends, 1));
	const material = new THREE.ShaderMaterial({
		uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
		vertexShader: /* glsl */ `
			attribute float aEnd;
			uniform float uTime;
			varying float vEnd;
			void main() {
				vec3 p = position;
				p.y = mod(p.y - uTime * 38.0, 60.0) - 2.0;
				p += aEnd * vec3(-0.25, -1.1, 0.0);
				vEnd = aEnd;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float uFlash;
			varying float vEnd;
			void main() {
				gl_FragColor = vec4(vec3(0.68, 0.76, 0.82) + uFlash, (0.26 - vEnd * 0.2) * (1.0 + uFlash));
			}
		`,
		transparent: true,
		depthWrite: false
	});
	return { mesh: new THREE.LineSegments(geometry, material), material };
}

/** The visible cone of the searchlight: brightest at the lamp, fading along its length. */
function buildBeam(): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
	const geometry = new THREE.CylinderGeometry(0.2, 5, 1, 32, 1, true);
	geometry.translate(0, -0.5, 0);
	geometry.rotateX(-Math.PI / 2);
	const material = new THREE.ShaderMaterial({
		uniforms: { uStrength: { value: 0.22 } },
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			void main() {
				vUv = uv;
				vec4 world = modelViewMatrix * vec4(position, 1.0);
				vNormal = normalize(normalMatrix * normal);
				vView = normalize(-world.xyz);
				gl_Position = projectionMatrix * world;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float uStrength;
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			void main() {
				float along = pow(1.0 - vUv.y, 1.6);
				float edge = pow(abs(dot(vNormal, vView)), 1.4);
				gl_FragColor = vec4(vec3(0.85, 0.92, 1.0), along * edge * uStrength);
			}
		`,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide
	});
	return { mesh: new THREE.Mesh(geometry, material), material };
}

/** Frees the geometry and materials of everything under an object. */
function release(root: THREE.Object3D): void {
	root.traverse((object) => {
		const mesh = object as THREE.Mesh;
		mesh.geometry?.dispose();
		const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
		if (Array.isArray(material)) material.forEach((m) => m.dispose());
		else material?.dispose();
	});
}

export function createPalaceScene(
	canvas: HTMLCanvasElement,
	options: PalaceSceneOptions
): PalaceScene {
	const { still, lowPower, title: showTitle } = options;
	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: !lowPower,
		powerPreference: 'high-performance'
	});
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1 : 1.5));
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 0.82;

	const clock = new THREE.Clock();
	const scene = new THREE.Scene();
	scene.background = makeSkyTexture();
	scene.fog = new THREE.FogExp2(COLORS.fog, 0.0042);

	const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 900);

	// Light: a cold moon, a dim sky, the searchlight, the red window and the lightning.
	scene.add(new THREE.HemisphereLight(0x2f465e, 0x040506, 0.9));
	const moon = new THREE.DirectionalLight(0xa9c0dc, 1.1);
	moon.position.set(-60, 80, 50);
	scene.add(moon);
	const lightning = new THREE.DirectionalLight(0xd2e2ff, 0);
	lightning.position.set(40, 120, 60);
	scene.add(lightning);
	const facadeFill = new THREE.SpotLight(0x8fa6bb, 220, 150, 0.6, 0.9, 1.4);
	facadeFill.position.set(0, -1, 40);
	facadeFill.target.position.set(0, 10, 0);
	scene.add(facadeFill, facadeFill.target);
	const redLight = new THREE.PointLight(0xff2a1a, 45, 30, 1.6);
	redLight.position.set(0, 10.5, 10);
	scene.add(redLight);
	const search = new THREE.SpotLight(0xe8f2ff, 1600, 220, 0.07, 0.6, 1.5);
	const boatPosition = new THREE.Vector3(34, 1.8, 58);
	search.position.copy(boatPosition);
	scene.add(search, search.target);

	// The estate turns as one: palace, lawn and palms, so it is seen at three-quarters.
	const estate = new THREE.Group();
	estate.rotation.y = ESTATE_TURN;
	scene.add(estate);

	let redWindow: THREE.MeshStandardMaterial | null = null;
	let disposed = false;
	const palaceReady = loadPalace().then(({ group, redWindow: red }) => {
		if (disposed) return release(group);
		group.scale.setScalar(PALACE_SCALE);
		group.position.y = 0.2;
		estate.add(group);
		redWindow = red;
		const marker = group.getObjectByName('RedWindow');
		if (marker) {
			estate.updateMatrixWorld(true);
			marker.getWorldPosition(redLight.position);
			redLight.position.z += 2.5;
		}
	});

	let title: THREE.Group | null = null;
	let titleMaterials: THREE.MeshStandardMaterial[] = [];
	let titleLitAt = Infinity;
	const titleReady = showTitle
		? loadTitle().then(({ group, materials }) => {
				if (disposed) return release(group);
				title = group;
				titleMaterials = materials;
				scene.add(group);
			})
		: Promise.resolve();

	const ready = Promise.all([palaceReady, titleReady]).then(() => {
		if (disposed) return;
		titleLitAt = clock.getElapsedTime();
		resize();
	});

	// Cold uplights graze the facade from the lawn, like a monument at night.
	if (!lowPower) {
		for (const x of [-30, -18, -6, 6, 18, 30]) {
			const uplight = new THREE.SpotLight(0xbcd6e4, 55, 24, 0.6, 0.9, 1.8);
			uplight.position.set(x, 0.3, 8.4);
			uplight.target.position.set(x, 11, 5.5);
			estate.add(uplight, uplight.target);
		}
	}

	// Trees behind the palace and palms between the palace and the river wall.
	const foliage = new THREE.MeshStandardMaterial({ color: COLORS.foliage, roughness: 1 });
	const treeGeometry = new THREE.IcosahedronGeometry(1, 1);
	for (let i = 0; i < 46; i++) {
		const tree = new THREE.Mesh(treeGeometry, foliage);
		const s = 4 + Math.random() * 5;
		tree.scale.set(s * 1.3, s, s);
		tree.position.set((Math.random() - 0.5) * 170, s * 0.7, -10 - Math.random() * 34);
		estate.add(tree);
	}
	const palms = [
		buildPalm(-44, 8.8, 15, -2.5),
		buildPalm(-52, 9.4, 12, 1.5),
		buildPalm(45, 9, 13.5, -1.5),
		buildPalm(53, 9.2, 16, 2.5)
	];
	estate.add(...palms);
	const ground = new THREE.Mesh(
		new THREE.PlaneGeometry(320, 120),
		new THREE.MeshStandardMaterial({ color: 0x050b08, roughness: 1 })
	);
	ground.rotation.x = -Math.PI / 2;
	ground.position.set(0, 0.2, -50);
	estate.add(ground);

	// The Pasig, reflecting everything.
	const waterSize = lowPower ? 256 : 512;
	const water = new Water(new THREE.PlaneGeometry(1200, 1200), {
		textureWidth: waterSize,
		textureHeight: waterSize,
		waterNormals: makeWaterNormals(128),
		sunDirection: moon.position.clone().normalize(),
		sunColor: 0x9fb7d4,
		waterColor: COLORS.water,
		distortionScale: 2.4,
		fog: true
	});
	water.rotation.x = -Math.PI / 2;
	water.position.y = -1.2;
	water.material.uniforms.size.value = 3;
	scene.add(water);

	// Patrol boat and its searchlight beam.
	const boat = new THREE.Group();
	const hullMaterial = new THREE.MeshStandardMaterial({ color: 0x0b1013, roughness: 0.8 });
	boat.add(place(box(7, 1.2, 2.6, hullMaterial), 0, 0, 0));
	boat.add(place(box(2.6, 1.6, 2, hullMaterial), -0.8, 1.3, 0));
	boat.add(
		place(
			new THREE.Mesh(
				new THREE.SphereGeometry(0.35, 12, 12),
				new THREE.MeshBasicMaterial({ color: 0xf2f8ff })
			),
			1.6,
			1.4,
			0
		)
	);
	boat.position.set(boatPosition.x + 1.6, 0.1, boatPosition.z);
	boat.rotation.y = Math.PI;
	scene.add(boat);
	const { mesh: beam } = buildBeam();
	scene.add(beam);

	// Fog banks over the water.
	const fogTexture = makeSoftTexture('rgba(150,170,185,0.55)');
	const fogBanks = Array.from({ length: 7 }, (_, i) => {
		const sprite = new THREE.Sprite(
			new THREE.SpriteMaterial({
				map: fogTexture,
				transparent: true,
				opacity: 0.16,
				depthWrite: false
			})
		);
		sprite.scale.set(70, 10, 1);
		sprite.position.set(-90 + i * 30, 1.5, 14 + (i % 3) * 10);
		scene.add(sprite);
		return sprite;
	});

	// Storm clouds, lit from inside by lightning.
	const cloudMaterial = new THREE.SpriteMaterial({
		map: makeSoftTexture('rgba(70,86,102,0.55)'),
		fog: false,
		transparent: true,
		depthWrite: false,
		color: 0xffffff
	});
	const clouds = Array.from({ length: 9 }, (_, i) => {
		const sprite = new THREE.Sprite(cloudMaterial);
		sprite.scale.set(110, 36, 1);
		sprite.position.set(-160 + i * 40, 52 + (i % 3) * 8, -80);
		scene.add(sprite);
		return sprite;
	});

	const { mesh: rain, material: rainMaterial } = buildRain(lowPower ? 1800 : 4200);
	if (!still) scene.add(rain);

	// A lightning bolt, redrawn for every strike.
	const boltMaterial = new THREE.LineBasicMaterial({
		color: 0xe8f3ff,
		transparent: true,
		opacity: 0
	});
	let bolt = new THREE.Line(new THREE.BufferGeometry(), boltMaterial);
	scene.add(bolt);
	function redrawBolt(): void {
		scene.remove(bolt);
		bolt.geometry.dispose();
		const points: THREE.Vector3[] = [];
		let x = 20 + Math.random() * 60;
		for (let y = 90; y > 22; y -= 6 + Math.random() * 6) {
			points.push(new THREE.Vector3(x, y, -70));
			x += (Math.random() - 0.5) * 9;
		}
		bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), boltMaterial);
		scene.add(bolt);
	}

	const composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.5, 0.92);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());

	function resize(): void {
		const parent = canvas.parentElement!;
		const width = parent.clientWidth;
		const height = parent.clientHeight;
		renderer.setSize(width, height, false);
		composer.setSize(width, height);
		bloom.resolution.set(width / 2, height / 2);
		camera.aspect = width / height;
		camera.fov = camera.aspect < 1 ? 50 : 30;
		camera.updateProjectionMatrix();
		fitTitle();
		if (still) render(0);
	}

	/** Sizes the letters to the view: most of a phone's width, less on a wide screen. */
	function fitTitle(): void {
		if (!title) return;
		const distance = cameraDistance() - TITLE_Z;
		const viewWidth =
			2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
		const titleWidth = Math.min(viewWidth * (camera.aspect < 1 ? 0.86 : 0.62), 70);
		title.scale.setScalar(titleWidth / TITLE_MODEL_WIDTH);
		title.position.set(0, camera.aspect < 1 ? TITLE_BASE_Y + 2 : TITLE_BASE_Y, TITLE_Z);
	}

	function cameraDistance(): number {
		return camera.aspect < 1 ? 92 : 104;
	}

	const pointer = new THREE.Vector2();
	const smoothPointer = new THREE.Vector2();
	let nextStrike = 4;
	let strikeStart = -10;

	function strikeIntensity(t: number): number {
		const s = t - strikeStart;
		if (s < 0 || s > 0.45) return 0;
		if (s < 0.06) return 1;
		if (s < 0.12) return 0.15;
		if (s < 0.2) return 0.8;
		return 0.8 * (1 - (s - 0.2) / 0.25);
	}

	function render(t: number): void {
		smoothPointer.lerp(pointer, 0.04);
		camera.position.set(
			Math.sin(t * 0.05) * 2 + smoothPointer.x * 6,
			6.5 + Math.sin(t * 0.07) * 0.6 - smoothPointer.y * 3,
			cameraDistance() + Math.sin(t * 0.03) * 3
		);
		camera.lookAt(0, camera.aspect < 1 ? -4 : 0.5, 0);

		// Searchlight sweeps the facade back and forth.
		const sweep = Math.sin(t * 0.22);
		search.target.position.set(sweep * 28, 8 + Math.sin(t * 0.5) * 2, 7);
		estate.localToWorld(search.target.position);
		search.target.updateMatrixWorld();
		const toTarget = search.target.position.clone().sub(boatPosition);
		beam.position.copy(boatPosition);
		beam.scale.set(1, 1, toTarget.length());
		beam.lookAt(search.target.position);

		boat.position.y = 0.1 + Math.sin(t * 1.4) * 0.15;
		boat.rotation.z = Math.sin(t * 1.1) * 0.03;
		palms.forEach((palm, i) => (palm.rotation.z = Math.sin(t * 0.8 + i) * 0.02));
		fogBanks.forEach((bank, i) => (bank.position.x = -90 + i * 30 + Math.sin(t * 0.05 + i) * 8));
		clouds.forEach((cloud, i) => (cloud.position.x = -160 + i * 40 + Math.sin(t * 0.02 + i) * 12));

		// The red window flickers like a dying lamp.
		const cycle = t % 7;
		const out = (cycle > 3.1 && cycle < 3.45) || (cycle > 5.6 && cycle < 5.85);
		const flicker = out ? 0.1 + Math.random() * 0.3 : 1;
		if (redWindow) redWindow.emissiveIntensity = 3 * flicker;
		redLight.intensity = 45 * flicker;

		// Lightning every 6 to 14 seconds.
		if (!still && t > nextStrike) {
			strikeStart = t;
			nextStrike = t + 6 + Math.random() * 8;
			redrawBolt();
		}
		const flash = strikeIntensity(t);
		lightning.intensity = flash * 7;
		const glow = still ? TITLE_GLOW : TITLE_GLOW * tubeFlicker(t - titleLitAt);
		// The letters take only a little of the lightning, or it would wash them out.
		for (const material of titleMaterials) {
			material.emissiveIntensity = glow;
			material.color.copy(material.userData.base).multiplyScalar(1 - flash * 0.82);
		}
		boltMaterial.opacity = flash;
		cloudMaterial.color.setScalar(1 + flash * 3);
		rainMaterial.uniforms.uFlash.value = flash * 0.6;
		rainMaterial.uniforms.uTime.value = t;
		water.material.uniforms.time.value = t * 0.4;

		composer.render();
	}

	function loop(): void {
		render(clock.getElapsedTime());
	}

	function handleVisibility(): void {
		renderer.setAnimationLoop(document.hidden || still ? null : loop);
	}

	const observer = new ResizeObserver(resize);
	observer.observe(canvas.parentElement!);
	resize();
	if (still) render(0);
	else renderer.setAnimationLoop(loop);
	document.addEventListener('visibilitychange', handleVisibility);

	return {
		ready,
		setPointer(x: number, y: number) {
			pointer.set(x, y);
		},
		dispose() {
			disposed = true;
			renderer.setAnimationLoop(null);
			observer.disconnect();
			document.removeEventListener('visibilitychange', handleVisibility);
			release(scene);
			composer.dispose();
			renderer.dispose();
		}
	};
}
