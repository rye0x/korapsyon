<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { peerService } from '$lib/services/peer.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import ParticipantsList from '$lib/components/ParticipantsList.svelte';
	import RoomCodeDisplay from '$lib/components/RoomCodeDisplay.svelte';
	import ConnectionStatus from '$lib/components/ConnectionStatus.svelte';
	import GameLobby from '$lib/components/GameLobby.svelte';
	import RoleCard from '$lib/components/RoleCard.svelte';
	import PresidentCard from '$lib/components/PresidentCard.svelte';
	import RoleRevealDialog from '$lib/components/RoleRevealDialog.svelte';
	import SendMessageDialog from '$lib/components/SendMessageDialog.svelte';
	import IncomingMessageDialog from '$lib/components/IncomingMessageDialog.svelte';
	import PresidentRevealDialog from '$lib/components/PresidentRevealDialog.svelte';
	import { Toaster } from '$lib/components/ui/sonner';
	import { toast } from 'svelte-sonner';
	import * as Popover from '$lib/components/ui/popover';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Crown from '@lucide/svelte/icons/crown';
	import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import Eye from '@lucide/svelte/icons/eye';
	import Star from '@lucide/svelte/icons/star';
	import StarOff from '@lucide/svelte/icons/star-off';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import UserX from '@lucide/svelte/icons/user-x';
	import MoreVertical from '@lucide/svelte/icons/more-vertical';

	const code = $derived(page.params.code);
	let isInitializing = $state(true);
	let showRoleDialog = $state(false);
	let showSendMessageDialog = $state(false);
	let sendMessageTargetId = $state('');
	let sendMessageTargetName = $state('');
	let showIncomingMessage = $state(false);
	let showPresidentDialog = $state(false);
	let openPopoverId = $state<string | null>(null);

	const isLocalPresident = $derived(
		gameStore.presidentId != null &&
		gameStore.presidentId === roomStore.localParticipant?.id
	);

	onMount(() => {
		roomStore.setGameCallbacks({
			onGameStart: (roleAssignments) => {
				gameStore.receiveGameStart(roleAssignments);
			},
			onGameRoleAssignment: (role) => {
				gameStore.receiveRoleAssignment(role);
			},
			onPresidentUpdate: (presidentId) => {
				gameStore.receivePresidentUpdate(presidentId);
				if (presidentId) {
					const name = roomStore.participants.find((p) => p.id === presidentId)?.name;
					toast.info(`${name ?? 'A player'} is now the President`);
				} else {
					toast.info('The presidency has ended');
				}
			},
			onAdminMessage: (message) => {
				gameStore.receiveAdminMessage(message);
				showIncomingMessage = true;
			}
		});

		if (!code) {
			isInitializing = false;
			return;
		}

		if (roomStore.isConnected && roomStore.code === code) {
			isInitializing = false;
			gameStore.restoreGameSession();
			return;
		}

		if (roomStore.hasStoredSession(code)) {
			roomStore.reconnectToRoom(code).then((success) => {
				isInitializing = false;
				if (!success) {
					toast.error('Failed to reconnect to room');
				} else {
					gameStore.restoreGameSession();
				}
			});
		} else {
			isInitializing = false;
		}
	});

	$effect(() => {
		if (gameStore.showRoleReveal) {
			showRoleDialog = true;
		}
	});

	$effect(() => {
		if (gameStore.incomingMessage) {
			showIncomingMessage = true;
		}
	});

	$effect(() => {
		if (gameStore.showPresidentReveal) {
			showPresidentDialog = true;
		}
	});

	$effect(() => {
		if (
			browser &&
			!isInitializing &&
			!roomStore.isConnected &&
			!roomStore.isReconnecting &&
			roomStore.connectionStatus !== 'connecting'
		) {
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			void goto(`${base}/`);
		}
	});

	$effect(() => {
		if (roomStore.error && !isInitializing) {
			toast.error(roomStore.error);
		}
	});

	function handleLeaveRoom() {
		gameStore.endGame();
		void roomStore.leaveRoom().then(() => {
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			void goto(`${base}/`);
		});
	}

	function handleStartGame() {
		const success = gameStore.startGame();
		if (success) {
			toast.success('Game started! Roles have been assigned.');
		} else {
			toast.error('Failed to start game. Check player count.');
		}
	}

	function handleCloseRoleReveal() {
		showRoleDialog = false;
		gameStore.closeRoleReveal();
	}

	function handleViewRole() {
		showRoleDialog = true;
	}

	function handleMakePresident(participantId: string) {
		openPopoverId = null;
		gameStore.setPresident(participantId);
		const name = roomStore.participants.find((p) => p.id === participantId)?.name;
		toast.success(`${name ?? 'Player'} is now the President`);
	}

	function handleEndPresidency() {
		openPopoverId = null;
		gameStore.endPresidency();
		toast.info('Presidency has ended');
	}

	function handleOpenSendMessage(participantId: string, participantName: string) {
		openPopoverId = null;
		sendMessageTargetId = participantId;
		sendMessageTargetName = participantName;
		showSendMessageDialog = true;
	}

	function handleKickFromMain(participantId: string) {
		openPopoverId = null;
		roomStore.kickParticipant(participantId);
	}

	function handleSendMessage(targetId: string, targetName: string, message: string) {
		gameStore.sendAdminMessage(targetId, targetName, message);
		toast.success(`Message sent to ${targetName}`);
	}

	function handleDismissIncomingMessage() {
		showIncomingMessage = false;
		gameStore.dismissIncomingMessage();
	}

	function handleClosePresidentReveal() {
		showPresidentDialog = false;
		gameStore.closePresidentReveal();
	}
</script>

<Toaster position="top-center" />

<RoleRevealDialog
	bind:open={showRoleDialog}
	role={gameStore.localRole}
	onClose={handleCloseRoleReveal}
/>

<SendMessageDialog
	bind:open={showSendMessageDialog}
	targetId={sendMessageTargetId}
	targetName={sendMessageTargetName}
	onSend={handleSendMessage}
	onClose={() => { showSendMessageDialog = false; }}
/>

<IncomingMessageDialog
	bind:open={showIncomingMessage}
	message={gameStore.incomingMessage}
	onDismiss={handleDismissIncomingMessage}
/>

<PresidentRevealDialog
	bind:open={showPresidentDialog}
	onClose={handleClosePresidentReveal}
/>

{#if isInitializing || roomStore.isReconnecting}
	<div class="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
		<Loader2 class="h-8 w-8 animate-spin text-primary" />
		<div class="text-center">
			<h2 class="text-lg font-medium">Reconnecting to room...</h2>
			<p class="text-sm text-muted-foreground">Room code: {code}</p>
		</div>
	</div>
{:else}
	<div class="min-h-screen bg-background">
		<header class="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
			<div class="container mx-auto flex h-14 items-center justify-between px-4">
				<div class="flex items-center gap-3">
					<Button variant="ghost" size="icon" href="/" onclick={handleLeaveRoom}>
						<ArrowLeft class="h-5 w-5" />
					</Button>
					<div class="flex items-center gap-2">
						<span class="font-mono text-sm font-medium text-muted-foreground">Room:</span>
						<span class="font-mono text-sm font-bold">{code}</span>
						{#if roomStore.isAdmin}
							<span class="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
								<Crown class="h-3 w-3" />
								Admin
							</span>
						{/if}
						{#if gameStore.presidentName}
							<span class="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600">
								<Star class="h-3 w-3" />
								President: {gameStore.presidentName}
							</span>
						{/if}
						<ConnectionStatus
							status={roomStore.connectionStatus}
							connectedPeers={peerService.connectedPeersCount}
						/>
					</div>
				</div>
				<div class="flex items-center gap-2">
					{#if gameStore.phase !== 'lobby' && gameStore.localRole && !roomStore.isAdmin}
						<Button variant="outline" size="sm" class="gap-2" onclick={handleViewRole}>
							<Eye class="h-4 w-4" />
							View Role
						</Button>
					{/if}
					<Button variant="outline" size="sm" class="gap-2" onclick={handleLeaveRoom}>
						<LogOut class="h-4 w-4" />
						Leave
					</Button>
				</div>
			</div>
		</header>

		<main class="container mx-auto px-4 py-6">
			<div class="grid gap-6 lg:grid-cols-3">
				<div class="lg:col-span-2">
					{#if gameStore.phase === 'lobby'}
						<Card.Root class="h-full">
							<Card.Header>
								<Card.Title class="flex items-center gap-2">
									<Gamepad2 class="h-5 w-5" />
									Game Session
								</Card.Title>
								<Card.Description>
									{#if roomStore.isAdmin}
										You are the administrator (moderator) of this session. You will not receive a role.
									{:else}
										You have joined the session. Waiting for the administrator to start the game.
									{/if}
								</Card.Description>
							</Card.Header>
							<Card.Content>
								<div class="flex min-h-[300px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 p-8 text-center">
									<Gamepad2 class="mb-4 h-12 w-12 text-muted-foreground/50" />
									<h3 class="mb-2 text-lg font-medium text-muted-foreground">
										Waiting for Players
									</h3>
									<p class="max-w-sm text-sm text-muted-foreground/75">
										The game will begin once the administrator starts it. Make sure all players have joined before starting.
									</p>
								</div>
							</Card.Content>
						</Card.Root>
					{:else if gameStore.phase === 'role-reveal'}
						<Card.Root class="h-full">
							<Card.Header>
								<Card.Title class="flex items-center gap-2">
									<Gamepad2 class="h-5 w-5" />
									Game in Progress - Role Reveal
								</Card.Title>
								<Card.Description>
									{#if roomStore.isAdmin}
										Players are viewing their assigned roles. You are the moderator.
									{:else}
										Review your role and prepare for the game to begin.
									{/if}
								</Card.Description>
							</Card.Header>
							<Card.Content>
								{#if roomStore.isAdmin}
									<div class="space-y-4">
										<div class="rounded-lg border bg-muted/30 p-4 text-center">
											<p class="text-sm text-muted-foreground">
												As the moderator, you oversee the game but do not participate as a player. Click the menu on any player for actions.
											</p>
										</div>
										<div class="space-y-2">
											<h4 class="font-medium">Role Distribution</h4>
											<div class="grid gap-2 sm:grid-cols-2">
												{#each gameStore.playerRoles as playerRole}
													<div class="flex items-center justify-between rounded-lg border p-3 text-sm {playerRole.participantId === gameStore.presidentId ? 'border-amber-500/50 bg-amber-500/5' : ''}">
														<div class="flex items-center gap-2 min-w-0">
															{#if playerRole.participantId === gameStore.presidentId}
																<Star class="h-3.5 w-3.5 shrink-0 text-amber-500" />
															{/if}
															<span class="font-medium truncate">{playerRole.participantName}</span>
														</div>
														<div class="flex items-center gap-1.5 shrink-0">
															<span class="text-muted-foreground">{playerRole.role.name}</span>
															<Popover.Root bind:open={
																() => openPopoverId === playerRole.participantId,
																(v) => openPopoverId = v ? playerRole.participantId : null
															}>
																<Popover.Trigger>
																	<button
																		class="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
																		title="Player actions"
																	>
																		<MoreVertical class="h-4 w-4" />
																	</button>
																</Popover.Trigger>
																<Popover.Content class="w-48 p-1" align="end">
																	<div class="flex flex-col gap-0.5">
																		{#if playerRole.participantId === gameStore.presidentId}
																			<button
																				class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
																				onclick={() => handleEndPresidency()}
																			>
																				<StarOff class="h-4 w-4 text-amber-500" />
																				End Presidency
																			</button>
																		{:else}
																			<button
																				class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
																				onclick={() => handleMakePresident(playerRole.participantId)}
																			>
																				<Star class="h-4 w-4 text-amber-500" />
																				Make President
																			</button>
																		{/if}
																		<button
																			class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
																			onclick={() => handleOpenSendMessage(playerRole.participantId, playerRole.participantName)}
																		>
																			<MessageSquare class="h-4 w-4 text-blue-500" />
																			Send Message
																		</button>
																		<div class="my-0.5 h-px bg-border"></div>
																		<button
																			class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-destructive/10 text-destructive transition-colors text-left"
																			onclick={() => handleKickFromMain(playerRole.participantId)}
																		>
																			<UserX class="h-4 w-4" />
																			Kick Player
																		</button>
																	</div>
																</Popover.Content>
															</Popover.Root>
														</div>
													</div>
												{/each}
											</div>
										</div>
									</div>
								{:else if gameStore.localRole}
									<div class="space-y-4">
										<RoleCard role={gameStore.localRole} />
										{#if isLocalPresident}
											<PresidentCard />
										{/if}
									</div>
								{:else}
									<div class="flex min-h-[200px] items-center justify-center">
										<Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
									</div>
								{/if}
							</Card.Content>
						</Card.Root>
					{:else}
						<Card.Root class="h-full">
							<Card.Header>
								<Card.Title class="flex items-center gap-2">
									<Gamepad2 class="h-5 w-5" />
									Game in Progress
								</Card.Title>
								<Card.Description>
									Round {gameStore.round} - {gameStore.phase}
								</Card.Description>
							</Card.Header>
							<Card.Content>
								<div class="flex min-h-[300px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 p-8 text-center">
									<Gamepad2 class="mb-4 h-12 w-12 text-muted-foreground/50" />
									<h3 class="mb-2 text-lg font-medium text-muted-foreground">
										Game Phase: {gameStore.phase}
									</h3>
									<p class="max-w-sm text-sm text-muted-foreground/75">
										Game actions will be implemented in future updates.
									</p>
								</div>
							</Card.Content>
						</Card.Root>
					{/if}
				</div>

				<div class="flex flex-col gap-6">
					{#if roomStore.isAdmin && code}
						<RoomCodeDisplay {code} />
					{/if}

					{#if gameStore.phase === 'lobby'}
						<GameLobby onStartGame={handleStartGame} />
					{/if}

					<ParticipantsList
						participants={roomStore.participants}
						localParticipantId={roomStore.localParticipant?.id}
						isAdmin={roomStore.isAdmin}
						presidentId={gameStore.presidentId}
						onKick={(id) => roomStore.kickParticipant(id)}
					/>
				</div>
			</div>
		</main>
	</div>
{/if}
