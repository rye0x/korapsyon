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
	// The "Reconnecting..." splash hides once the socket is ready.
	await expect(page.getByText('Reconnecting to room...')).toBeHidden({ timeout: 30_000 });
}

// ---------------------------------------------------------------------------
// Landing + lobby
// ---------------------------------------------------------------------------

test.describe('Landing page', () => {
	test('shows title and navigation', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Korapsyon' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Play', exact: true })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Credits' })).toBeVisible();
	});

	test('Play link navigates to /play', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('link', { name: 'Play', exact: true }).click();
		await page.waitForURL('**/play');
		await expect(page.getByRole('button', { name: 'Create Room' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Join Room' })).toBeVisible();
	});
});

// ---------------------------------------------------------------------------
// Play lobby — dialog validation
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
		await expect(page.getByRole('heading', { name: 'Start the game' })).toBeVisible({ timeout: 15_000 });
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
// Running game — moderator in the browser, 13 players as WebSocket clients
// ---------------------------------------------------------------------------

/** Opens the players' sockets from inside the page, so they send its Origin. */
async function joinPlayers(page: Page, code: string, count: number) {
	await page.evaluate(
		async ({ code, count }) => {
			const join = (i: number) =>
				new Promise<void>((resolve, reject) => {
					const ws = new WebSocket(`ws://127.0.0.1:2073/parties/main/${code}`);
					ws.onopen = () =>
						ws.send(
							JSON.stringify({
								kind: 'join',
								payload: { roomCode: code, displayName: `Player ${i + 1}` }
							})
						);
					ws.onmessage = (event) => {
						const message = JSON.parse(event.data);
						if (message.kind === 'joined') resolve();
						if (message.kind === 'error') reject(new Error(message.code));
					};
				});
			await Promise.all(Array.from({ length: count }, (_, i) => join(i)));
		},
		{ code, count }
	);
}

test('moderator can start with 13 players who join at once, and survives a refresh', async ({
	page
}) => {
	const code = await createRoom(page, 'Mod');
	await waitForRoomReady(page);
	await joinPlayers(page, code, 13);

	const startBtn = page.getByRole('button', { name: /Start Game/i });
	await expect(startBtn).toBeEnabled();
	await startBtn.click();
	await expect(page.getByText('Year 1').first()).toBeVisible();

	await page.reload();
	await expect(page.getByText('Year 1').first()).toBeVisible();
	// The old bug kicked the moderator a moment after reconnecting.
	await page.waitForTimeout(1000);
	expect(page.url()).toContain(`/room/${code}`);
	await expect(page.getByRole('button', { name: 'Advance to Year 2' })).toBeVisible();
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
