/**
 * Tilts a card toward the pointer, like holding it in your hand, with a soft
 * glare that follows the light. Mouse only: touch and reduced motion get a flat card.
 */
export function tilt(node: HTMLElement, maxDegrees = 9) {
	const reduced =
		matchMedia('(prefers-reduced-motion: reduce)').matches ||
		document.documentElement.dataset.motion === 'reduce';
	if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

	const glare = document.createElement('span');
	glare.className = 'card-glare';
	glare.setAttribute('aria-hidden', 'true');
	node.append(glare);

	const target = { x: 0, y: 0, lift: 0 };
	const current = { x: 0, y: 0, lift: 0 };
	let frame = 0;

	function step(): void {
		// A critically damped follow: quick to catch the pointer, no wobble.
		current.x += (target.x - current.x) * 0.16;
		current.y += (target.y - current.y) * 0.16;
		current.lift += (target.lift - current.lift) * 0.16;
		node.style.transform = `perspective(900px) rotateX(${(-current.y * maxDegrees).toFixed(2)}deg) rotateY(${(current.x * maxDegrees).toFixed(2)}deg) scale(${(1 + current.lift * 0.03).toFixed(4)})`;
		glare.style.opacity = current.lift.toFixed(3);
		glare.style.background = `radial-gradient(circle at ${50 + current.x * 90}% ${50 + current.y * 90}%, rgb(255 255 255 / 0.32), transparent 55%)`;
		const settled =
			Math.abs(target.x - current.x) < 0.001 &&
			Math.abs(target.y - current.y) < 0.001 &&
			Math.abs(target.lift - current.lift) < 0.001;
		if (settled && target.lift === 0) {
			node.style.transform = '';
			frame = 0;
			return;
		}
		frame = requestAnimationFrame(step);
	}

	function wake(): void {
		if (!frame) frame = requestAnimationFrame(step);
	}

	function onMove(e: PointerEvent): void {
		const rect = node.getBoundingClientRect();
		target.x = (e.clientX - rect.left) / rect.width - 0.5;
		target.y = (e.clientY - rect.top) / rect.height - 0.5;
		target.lift = 1;
		wake();
	}

	function onLeave(): void {
		target.x = 0;
		target.y = 0;
		target.lift = 0;
		wake();
	}

	node.addEventListener('pointermove', onMove);
	node.addEventListener('pointerleave', onLeave);

	return {
		destroy() {
			cancelAnimationFrame(frame);
			node.removeEventListener('pointermove', onMove);
			node.removeEventListener('pointerleave', onLeave);
			glare.remove();
		}
	};
}
