import { test, expect, type Page } from 'playwright/test';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Opens the "Create Room" dialog from the /play landing card.
 *
 * bits-ui's Dialog keeps its content mounted in the DOM even when closed
 * (via a Portal with visibility toggling), so `getByRole('button', { name: 'Create Room' })`
 * matches TWO buttons from the first render: the card trigger and the
 * dialog's submit button. We disambiguate by clicking the card's button
 * (scoped to the visible Card containing the landing copy) and waiting for
 * the dialog to become visible before returning.
 */
/** The home page opens on a "Press any key" screen once per session. */
async function pressStart(page: Page) {
	await page.goto('/');
	await page.getByRole('button', { name: /press any key|tap to start/i }).click();
}

async function openCreateDialog(page: Page) {
	// Wait for Svelte hydration to finish attaching event handlers. The button
	// is visible from SSR almost instantly, but clicks before hydration are no-ops.
	await page.waitForLoadState('networkidle');
	const trigger = page.getByRole('button', { name: 'Create Room' }).first();
	await expect(trigger).toBeVisible();
	await trigger.click();
	await expect(page.locator('#create-name')).toBeVisible();
}

async function openJoinDialog(page: Page) {
	await page.waitForLoadState('networkidle');
	const trigger = page.getByRole('button', { name: 'Join Room' }).first();
	await expect(trigger).toBeVisible();
	await trigger.click();
	await expect(page.locator('#join-name')).toBeVisible();
}

/**
 * Create a room as admin and wait for the room page to load.
 * Returns the generated 6-character room code.
 *
 * Notes:
 *  - The "Create Room" text appears on both the landing card button and the
 *    dialog's submit button, so we scope the dialog submit via `.last()`.
 *  - PeerJS uses an external signaling server on first connect; room creation
 *    can take several seconds, so we use a generous URL-change timeout.
 */
async function createRoom(page: Page, name: string): Promise<string> {
	await page.goto('/play');
	await openCreateDialog(page);
	await page.locator('#create-name').fill(name);
	// Scope to the dialog so we hit the submit button, not the landing card button.
	await page.getByRole('dialog').getByRole('button', { name: 'Create Room' }).click();
	await page.waitForURL(/\/room\/[A-Z0-9]{6}/, { timeout: 30_000 });
	const match = page.url().match(/\/room\/([A-Z0-9]{6})/);
	if (!match) throw new Error(`Could not parse room code from URL: ${page.url()}`);
	return match[1];
}

async function waitForRoomReady(page: Page) {
	// The "Reconnecting..." splash hides once peerService is ready.
	await expect(page.getByText('Reconnecting to room...')).toBeHidden({ timeout: 30_000 });
}

// ---------------------------------------------------------------------------
// Landing + lobby
// ---------------------------------------------------------------------------

test.describe('Landing page', () => {
	test('shows title and navigation', async ({ page }) => {
		await pressStart(page);
		await expect(page.getByRole('heading', { name: 'Korapsyon' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Join room' }).first()).toBeVisible();
		await expect(page.getByRole('link', { name: 'Characters' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Credits' })).toBeVisible();
	});

	test('/play opens the menu without the start screen', async ({ page }) => {
		await page.goto('/play');
		await expect(page.getByRole('button', { name: /press any key|tap to start/i })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Create Room' }).first()).toBeVisible();
		await expect(page.getByRole('button', { name: 'Join Room' }).first()).toBeVisible();
	});
});

// ---------------------------------------------------------------------------
// Play lobby — dialog validation (no PeerJS needed)
// ---------------------------------------------------------------------------

test.describe('Play lobby — validation', () => {
	test('Create Room dialog rejects empty name', async ({ page }) => {
		await page.goto('/play');
		await openCreateDialog(page);
		// Ensure the name input is empty — the component prefills from localStorage.
		const nameInput = page.locator('#create-name');
		await expect(nameInput).toBeVisible();
		await nameInput.fill('');
		// Submit from inside the dialog.
		await page.getByRole('dialog').getByRole('button', { name: 'Create Room' }).click();
		await expect(page.getByText('Please enter your name')).toBeVisible();
	});

	test('Join Room dialog rejects empty name', async ({ page }) => {
		await page.goto('/play');
		await openJoinDialog(page);
		const nameInput = page.locator('#join-name');
		await expect(nameInput).toBeVisible();
		await nameInput.fill('');
		await page.locator('#room-code').fill('ABCDEF');
		await page.getByRole('dialog').getByRole('button', { name: 'Join Room' }).click();
		await expect(page.getByText('Please enter your name')).toBeVisible();
	});

	test('Join Room dialog rejects short room code', async ({ page }) => {
		await page.goto('/play');
		await openJoinDialog(page);
		await page.locator('#join-name').fill('Tester');
		await page.locator('#room-code').fill('ABC');
		await page.getByRole('dialog').getByRole('button', { name: 'Join Room' }).click();
		await expect(page.getByText('Room code must be 6 characters')).toBeVisible();
	});
});

// ---------------------------------------------------------------------------
// Room creation — single admin only
// ---------------------------------------------------------------------------

test.describe('Room creation', () => {
	// These tests depend on the public PeerJS signaling server, which can be
	// slow or flaky. Give each test extra headroom beyond the global default.
	test.slow();

	test('admin creates a room and lands on the room page', async ({ page }) => {
		const code = await createRoom(page, 'TestAdmin');
		expect(code).toMatch(/^[A-Z0-9]{6}$/);
		await waitForRoomReady(page);

		await expect(page.getByText('You are the moderator')).toBeVisible();
		// Room code is shown in the header
		await expect(page.getByText(code).first()).toBeVisible();
	});

	test('admin sees the Game Lobby panel with role distribution', async ({ page }) => {
		await createRoom(page, 'LobbyAdmin');
		await waitForRoomReady(page);

		// GameLobby card is rendered in the sidebar
		await expect(page.getByRole('heading', { name: 'Start the game' })).toBeVisible({
			timeout: 15_000
		});
		await expect(page.getByRole('heading', { name: 'Roles in this game' })).toBeVisible();
		// Role counts from the lobby
		await expect(page.getByText('Good Politicians')).toBeVisible();
		await expect(page.getByText('Corrupt Politicians')).toBeVisible();
	});

	test('admin sees a disabled Start Game button when alone', async ({ page }) => {
		await createRoom(page, 'SoloAdmin');
		await waitForRoomReady(page);

		const startBtn = page.getByRole('button', { name: /Start Game/i });
		await expect(startBtn).toBeVisible({ timeout: 15_000 });
		await expect(startBtn).toBeDisabled();

		// Status message should indicate more players are needed
		await expect(page.getByText(/Need .* more player/)).toBeVisible();
	});

	test('admin can fill fake players in dev mode and start becomes enabled', async ({ page }) => {
		await createRoom(page, 'FakeFiller');
		await waitForRoomReady(page);

		// The "Fill N Players" button only exists when running via `vite dev`.
		const fillBtn = page.getByRole('button', { name: /Fill \d+ Players/ });
		if (!(await fillBtn.isVisible().catch(() => false))) {
			test.skip(true, 'Fill Players dev helper is not available (not running in dev mode)');
			return;
		}
		await fillBtn.click();

		const startBtn = page.getByRole('button', { name: /Start Game/i });
		await expect(startBtn).toBeEnabled({ timeout: 10_000 });
	});
});

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

test.describe('Room navigation', () => {
	test.slow();

	test('Leave button returns to landing page', async ({ page }) => {
		await createRoom(page, 'LeaveTester');
		await waitForRoomReady(page);

		await page.getByRole('button', { name: /Leave/ }).first().click();
		await page.waitForURL(/\/(play)?$/, { timeout: 10_000 });
	});
});

// ---------------------------------------------------------------------------
// Reconnecting
// ---------------------------------------------------------------------------

test.describe('Moderator reload', () => {
	test.slow();

	test('reloading during a game keeps the moderator in the room', async ({ page, context }) => {
		let gameServer = '';
		page.on('websocket', (socket) => {
			if (socket.url().includes('/parties/')) gameServer = socket.url().split('?')[0];
		});
		const code = await createRoom(page, 'ReloadTester');
		await waitForRoomReady(page);
		expect(gameServer).toContain(code);

		// Thirteen real connections, because the server refuses to start with fewer.
		const table = await context.newPage();
		await table.goto('/settings');
		await table.evaluate(
			({ url, roomCode }) => {
				for (let i = 1; i <= 13; i++) {
					const socket = new WebSocket(url);
					socket.onopen = () =>
						socket.send(
							JSON.stringify({
								kind: 'join',
								payload: {
									roomCode,
									displayName: `Seat ${i}`,
									persistedParticipantId: crypto.randomUUID()
								}
							})
						);
				}
			},
			{ url: gameServer, roomCode: code }
		);

		const start = page.getByRole('button', { name: /Start Game/i });
		await expect(start).toBeEnabled({ timeout: 15_000 });
		await start.click();
		const step = page.getByRole('heading', { name: 'Meet the roles' });
		await expect(step).toBeVisible({ timeout: 15_000 });

		await page.reload();
		await expect(step).toBeVisible({ timeout: 15_000 });
		// The removal used to arrive a moment after the game had come back.
		await page.waitForTimeout(3_000);
		await expect(page).toHaveURL(new RegExp(`/room/${code}$`));
		await expect(step).toBeVisible();
	});
});
