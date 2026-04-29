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
	import ProjectSelectionDialog from '$lib/components/ProjectSelectionDialog.svelte';
	import CommitteeSelectionDialog from '$lib/components/CommitteeSelectionDialog.svelte';
	import CommitteeVoteDialog from '$lib/components/CommitteeVoteDialog.svelte';
	import ProjectResultDialog from '$lib/components/ProjectResultDialog.svelte';
	import TrackerStrip from '$lib/components/TrackerStrip.svelte';
	import AdminTrackerPanel from '$lib/components/AdminTrackerPanel.svelte';
	import JailConfirmDialog from '$lib/components/JailConfirmDialog.svelte';
	import NightActionDialog from '$lib/components/NightActionDialog.svelte';
	import CoaInboxDialog from '$lib/components/CoaInboxDialog.svelte';
	import WinDialog from '$lib/components/WinDialog.svelte';
	import { Toaster } from '$lib/components/ui/sonner';
	import { toast } from 'svelte-sonner';
	import * as Popover from '$lib/components/ui/popover';
	import ChangeRoleDialog from '$lib/components/ChangeRoleDialog.svelte';
	import AdminTransferDialog from '$lib/components/AdminTransferDialog.svelte';
	import JailedScreen from '$lib/components/JailedScreen.svelte';
	import type { ProjectCard, CommitteeVote, VoteChoice, ProjectPhase, PlayerGameState, WinResult, CoaReport, RoleType, Role } from '$lib/types/game';
	import { BALANCE } from '$lib/types/game';
	import Moon from '@lucide/svelte/icons/moon';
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
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import Shield from '@lucide/svelte/icons/shield';
	import FileText from '@lucide/svelte/icons/file-text';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';

	const code = $derived(page.params.code);
	let isInitializing = $state(true);
	let showRoleDialog = $state(false);
	let showSendMessageDialog = $state(false);
	let sendMessageTargetId = $state('');
	let sendMessageTargetName = $state('');
	let showIncomingMessage = $state(false);
	let showPresidentDialog = $state(false);
	let openPopoverId = $state<string | null>(null);

	// Project system state
	let showProjectSelection = $state(false);
	let showCommitteeSelection = $state(false);
	let showCommitteeVote = $state(false);
	let showProjectResult = $state(false);

	// New feature state
	let showJailConfirm = $state(false);
	let jailTargetId = $state('');
	let jailTargetName = $state('');
	let showNightAction = $state(false);
	let nightActionRequest = $state<{ maxSteal: number } | null>(null);
	let showCoaInbox = $state(false);
	let showWin = $state(false);
	let pendingNightActions = $state<{ participantId: string; participantName: string; approveSteal: boolean }[]>([]);
	let adminAutoJailTarget = $state('');
	let adminTokhangTarget = $state('');
	let showChangeRole = $state(false);
	let showTransferDialog = $state(false);
	let transferTargetId = $state('');
	let transferTargetName = $state('');
	let isTransferring = $state(false);

	const isLocalPresident = $derived(
		gameStore.presidentId != null &&
		gameStore.presidentId === roomStore.localParticipant?.id
	);

	const localId = $derived(roomStore.localParticipant?.id ?? '');
	const localRole = $derived(gameStore.localRole);
	const isCorrupt = $derived(localRole?.type === 'corrupt-politician');
	const isCoa = $derived(localRole?.type === 'coa');
	const isGoodPolitician = $derived(localRole?.type === 'good-politician');
	const myPlayerState = $derived(localId ? gameStore.playerStates[localId] : null);
	const isJailed = $derived(
		!roomStore.isAdmin &&
		gameStore.phase !== 'lobby' &&
		(myPlayerState?.status === 'suspended' || myPlayerState?.status === 'eliminated')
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
			},
			// Project callbacks
			onProjectSelectionRequest: (payload) => {
				gameStore.receiveProjectSelectionRequest(
					payload.smallProject as ProjectCard,
					payload.largeProject as ProjectCard
				);
				showProjectSelection = true;
			},
			onProjectSelected: (payload) => {
				gameStore.receiveProjectSelected(payload.project as ProjectCard);
				if (roomStore.isAdmin) {
					showCommitteeSelection = true;
					toast.info('President has selected a project. Choose the committee.');
				}
			},
			onCommitteeAlert: (payload) => {
				gameStore.receiveCommitteeAlert(
					payload.project as ProjectCard,
					payload.committeeIds
				);
				toast.info('You have been selected for a project committee!');
			},
			onVoteRequest: (payload) => {
				gameStore.receiveVoteRequest(payload.project as ProjectCard);
				showCommitteeVote = true;
			},
			onVoteSubmitted: (payload) => {
				gameStore.receiveVoteSubmitted({
					participantId: payload.participantId,
					participantName: payload.participantName,
					vote: payload.vote as VoteChoice
				});
				toast.info(`${payload.participantName} has voted`);
			},
			onProjectResolved: (payload) => {
				gameStore.receiveProjectResolved(
					payload.project as ProjectCard,
					payload.result as 'success' | 'failure',
					payload.votes as CommitteeVote[]
				);
				showProjectResult = true;
			},
			onProjectPhaseUpdate: (payload) => {
				gameStore.receiveProjectPhaseUpdate(payload.phase as ProjectPhase);
			}
		});

		// Register new callbacks via peerService.setCallbacks
		peerService.setCallbacks({
			onTrackerUpdate: (raw: unknown) => {
				gameStore.receiveTrackerUpdate(raw as Parameters<typeof gameStore.receiveTrackerUpdate>[0]);
			},
			onPlayerJailed: (raw: unknown) => {
				const p = raw as { participantId: string; playerStates: Record<string, PlayerGameState>; reason: string };
				gameStore.receivePlayerJailed(p.participantId, p.playerStates);
				const pr = gameStore.playerRoles.find((r) => r.participantId === p.participantId);
				const name = pr?.participantName ?? 'A player';
				if (p.reason === 'hitman') {
					toast.error(`${name} has been permanently eliminated by the Hitman!`);
				} else {
					const ps = p.playerStates[p.participantId];
					if (ps?.status === 'eliminated') {
						toast.error(`${name} has been permanently eliminated!`);
					} else {
						toast.warning(`${name} has been jailed (Strike ${ps?.strikes ?? 1})`);
					}
				}
			},
			onNightActionRequest: (raw: unknown) => {
				const req = raw as { maxSteal: number };
				if (isCorrupt) {
					nightActionRequest = req;
					showNightAction = true;
				}
			},
			onNightActionSubmitted: (raw: unknown) => {
				if (roomStore.isAdmin) {
					const p = raw as { participantId: string; participantName: string; approveSteal: boolean };
					pendingNightActions = [...pendingNightActions, p];
					toast.info(`Night action received from ${p.participantName}`);
					handleApplyNightAction(p);
				}
			},
			onCoaAudit: (raw: unknown) => {
				const p = raw as { report: CoaReport };
				gameStore.receiveCoaAudit(p.report);
				showCoaInbox = true;
				toast.info('New audit report received from Moderator!');
			},
			onKabanAnnouncement: (raw: unknown) => {
				const p = raw as { kabanNgBayan: number };
				toast.info(`Kaban ng Bayan: ${p.kabanNgBayan}`);
			},
			onWinConditionTriggered: (raw: unknown) => {
				const p = raw as { result: WinResult };
				gameStore.receiveWinCondition(p.result);
				showWin = true;
			},
			onYearAdvanced: (raw: unknown) => {
				const p = raw as { year: number; kabanNgBayan: number; playerStates: Record<string, PlayerGameState> };
				gameStore.receiveYearAdvanced(p.year, p.kabanNgBayan, p.playerStates);
				toast.info(`Year ${p.year} has begun`);
			},
			onCoaSilenced: (_raw: unknown) => {
				gameStore.receiveCoaSilenced();
				toast.warning('You have been silenced! You cannot speak this round.', { duration: 8000 });
			},
			onRoleChanged: (raw: unknown) => {
				const p = raw as { role: Role };
				gameStore.receiveRoleChanged(p.role);
				toast.info(`Your role has been changed to: ${p.role.name}`);
			},
			onAdminTransfer: (raw: unknown) => {
				const payload = raw as import('$lib/types/game').AdminTransferPayload;
				toast.info('You are becoming the new admin. Reconnecting...');
				gameStore.importGameState(payload.gameState);
				void roomStore.acceptAdminTransfer(payload);
			},
			onAdminTransferNotice: (raw: unknown) => {
				const p = raw as { newAdminName: string };
				toast.info(`Admin role transferred to ${p.newAdminName}. Reconnecting...`);
			},
			onStateSync: (raw: unknown) => {
				const p = raw as {
					gameState: import('$lib/types/game').ExportedGameState;
					localRole: import('$lib/types/game').PlayerRole | null;
					participants: import('$lib/types/game').Participant[];
				};
				if (p.gameState && p.gameState.phase !== 'lobby') {
					gameStore.importGameState(p.gameState);
					if (p.localRole) {
						gameStore.setLocalRole(p.localRole.role);
					}
					toast.success('Reconnected to game session');
				}
			}
		});

		roomStore.setGameStateGetter(() => {
			if (gameStore.phase === 'lobby') return null;
			return gameStore.exportGameState();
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

	/** On page unload (refresh / tab close), release the admin peer ID on the
	 *  signaling server so a refresh can reclaim it quickly — but do NOT send
	 *  kick messages. Players will detect the dropped DataChannel, retry with
	 *  backoff, and reconnect once the admin's new page reclaims the ID.
	 *  Intentional room closure is handled by the Leave button (leaveRoom →
	 *  closeRoomForAll). */
	$effect(() => {
		if (!browser || !roomStore.isAdmin) return;
		const onUnload = () => {
			try {
				peerService.disconnectSignaling();
			} catch { /* best effort during unload */ }
		};
		window.addEventListener('beforeunload', onUnload);
		window.addEventListener('pagehide', onUnload);
		return () => {
			window.removeEventListener('beforeunload', onUnload);
			window.removeEventListener('pagehide', onUnload);
		};
	});

	/** Player-side unload: tear down the DataChannel synchronously so the
	 *  admin's `conn.on('close')` fires immediately and the ghost name is
	 *  flushed from the lobby instead of waiting on the heartbeat timeout.
	 *  Safari sometimes swallows the close event on tab close — pagehide is
	 *  the only reliable signal there. */
	$effect(() => {
		if (!browser || roomStore.isAdmin) return;
		const onUnload = () => {
			try {
				peerService.destroy();
			} catch { /* best effort during unload */ }
		};
		window.addEventListener('beforeunload', onUnload);
		window.addEventListener('pagehide', onUnload);
		return () => {
			window.removeEventListener('beforeunload', onUnload);
			window.removeEventListener('pagehide', onUnload);
		};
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
		if (gameStore.project.phase === 'resolved' && gameStore.project.result) {
			showProjectResult = true;
		}
	});

	$effect(() => {
		if (gameStore.winCondition && !showWin) {
			showWin = true;
		}
	});

	$effect(() => {
		if (gameStore.showNightAction && isCorrupt) {
			showNightAction = true;
		}
	});

	$effect(() => {
		if (gameStore.showCoaInbox && isCoa) {
			showCoaInbox = true;
		}
	});

	// Re-show project dialogs after session restore
	$effect(() => {
		const phase = gameStore.project.phase;
		if (phase === 'president-selecting' && isLocalPresident && gameStore.project.smallProject) {
			showProjectSelection = true;
		}
		if (phase === 'voting' && !roomStore.isAdmin && gameStore.project.selectedProject) {
			if (gameStore.project.committeeIds.includes(localId)) {
				showCommitteeVote = true;
			}
		}
	});

	$effect(() => {
		if (
			browser &&
			!isInitializing &&
			!isTransferring &&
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

	function handleOpenJail(participantId: string, participantName: string) {
		openPopoverId = null;
		jailTargetId = participantId;
		jailTargetName = participantName;
		showJailConfirm = true;
	}

	function handleConfirmJail() {
		showJailConfirm = false;
		const success = gameStore.jailPlayer(jailTargetId);
		if (success) {
			const ps = gameStore.playerStates[jailTargetId];
			if (ps?.status === 'eliminated') {
				toast.error(`${jailTargetName} has been permanently eliminated!`);
			} else {
				toast.warning(`${jailTargetName} has been jailed (Strike ${ps?.strikes ?? 1})`);
			}
		} else {
			toast.error('Could not jail player.');
		}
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

	// --- Project handlers ---

	function handleInitiateProject() {
		if (!gameStore.presidentId) {
			toast.error('Assign a President before starting a project.');
			return;
		}
		const success = gameStore.initiateProjectSelection();
		if (success) {
			toast.success('Project cards sent to the President.');
		} else {
			toast.error('Could not initiate project selection.');
		}
	}

	function handleProjectSelect(projectId: string) {
		showProjectSelection = false;
		gameStore.selectProject(projectId);
		toast.success('Project selected! Waiting for moderator to assign committee.');
	}

	function handleCommitteeConfirm(memberIds: string[]) {
		showCommitteeSelection = false;
		const success = gameStore.setCommittee(memberIds);
		if (success) {
			toast.success('Committee alerted! You may now initiate voting.');
		} else {
			toast.error('Failed to set committee.');
		}
	}

	function handleInitiateVoting() {
		const success = gameStore.initiateVoting();
		if (success) {
			toast.success('Voting has started for committee members.');
		} else {
			toast.error('Could not start voting.');
		}
	}

	function handleVoteSubmit(vote: VoteChoice) {
		showCommitteeVote = false;
		gameStore.submitVote(vote);
		toast.success('Your vote has been submitted.');
	}

	function handleProjectResultClose() {
		showProjectResult = false;
		if (roomStore.isAdmin) {
			gameStore.resetProject();
		}
	}

	// --- Night action handler (admin side — Nakaw consensus only) ---
	function handleApplyNightAction(action: { participantId: string; approveSteal: boolean }) {
		if (!roomStore.isAdmin) return;
		const result = gameStore.recordStealVote(action.participantId, action.approveSteal);
		if (result === 'approved') {
			toast.success('Nakaw approved unanimously — the heist succeeds.');
		} else if (result === 'rejected') {
			toast.warning('Nakaw rejected — at least one Corrupt voted No. No steal this year.');
		}
	}

	// --- Night action submit (corrupt player — Nakaw only) ---
	function handleNightActionSubmit(approveSteal: boolean) {
		showNightAction = false;
		gameStore.submitNightAction(approveSteal);
		toast.success('Night action submitted.');
	}

	// --- Admin ability execution ---
	function handleAdminAutoJail() {
		if (!adminAutoJailTarget) return;
		const success = gameStore.executeAutoJail(adminAutoJailTarget);
		if (success) {
			const name = gameStore.playerRoles.find((r) => r.participantId === adminAutoJailTarget)?.participantName ?? 'Player';
			toast.warning(`Auto Jail executed on ${name}.`);
			adminAutoJailTarget = '';
		} else {
			toast.error(`Not enough Public Spending (need ${gameStore.autoJailCost}).`);
		}
	}

	function handleAdminTokhang() {
		if (!adminTokhangTarget) return;
		const success = gameStore.applyHitman(adminTokhangTarget);
		if (success) {
			const name = gameStore.playerRoles.find((r) => r.participantId === adminTokhangTarget)?.participantName ?? 'Player';
			toast.error(`Tokhang executed — ${name} permanently eliminated.`);
			adminTokhangTarget = '';
		} else {
			toast.error('Tokhang failed — not enough Corruption Fund or target unavailable.');
		}
	}

	function handleAdminSuhol() {
		const success = gameStore.applySilenceCoa();
		if (success) {
			toast.warning('COA silenced via Suhol.');
		} else {
			toast.error('Suhol failed — not enough Corruption Fund.');
		}
	}

	// --- COA ---
	function handleSendAuditToCoa() {
		const success = gameStore.sendAuditToCoa();
		if (success) {
			toast.success('Audit report sent to COA.');
		} else {
			toast.error('Could not send audit — no COA player found.');
		}
	}

	// --- Year advancement ---
	function handleAdvanceYear() {
		gameStore.advanceYear();
		toast.success(`Advanced to Year ${gameStore.trackers.year}`);
	}

	// --- Announce Kaban ---
	function handleAnnounceKaban() {
		gameStore.announceKaban();
		toast.success(`Kaban ng Bayan announced: ${gameStore.trackers.kabanNgBayan}`);
	}

	// --- Change Role (admin testing) ---
	function handleChangeRole(participantId: string, roleType: RoleType) {
		showChangeRole = false;
		const success = gameStore.changePlayerRole(participantId, roleType);
		if (success) {
			const name = gameStore.playerRoles.find((r) => r.participantId === participantId)?.participantName ?? 'Player';
			toast.success(`Role changed for ${name}`);
		} else {
			toast.error('Failed to change role.');
		}
	}

	// --- Admin Transfer ---
	function handleTransferAdmin(participantId: string) {
		const targetName = roomStore.participants.find((p) => p.id === participantId)?.name ?? 'Player';
		openPopoverId = null;
		transferTargetId = participantId;
		transferTargetName = targetName;
		showTransferDialog = true;
	}

	async function confirmTransferAdmin() {
		showTransferDialog = false;
		isTransferring = true;
		toast.info(`Transferring admin to ${transferTargetName}...`);

		const success = await roomStore.transferAdmin(transferTargetId, {
			getGameState: () => gameStore.exportGameState(),
			onBecomePlayer: (gameState, newLocalRole) => {
				gameStore.applyTransferAsOldAdmin(gameState, newLocalRole as Role | null);
			}
		});

		isTransferring = false;
		if (success) {
			toast.success('Admin transferred. You are now a player.');
		} else {
			toast.error('Admin transfer failed.');
		}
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

<ProjectSelectionDialog
	bind:open={showProjectSelection}
	smallProject={gameStore.project.smallProject}
	largeProject={gameStore.project.largeProject}
	onSelect={handleProjectSelect}
/>

<CommitteeSelectionDialog
	bind:open={showCommitteeSelection}
	project={gameStore.project.selectedProject}
	players={gameStore.playerRoles}
	presidentId={gameStore.presidentId}
	onConfirm={handleCommitteeConfirm}
	onClose={() => { showCommitteeSelection = false; }}
/>

<CommitteeVoteDialog
	bind:open={showCommitteeVote}
	project={gameStore.project.selectedProject}
	onVote={handleVoteSubmit}
/>

<ProjectResultDialog
	bind:open={showProjectResult}
	project={gameStore.project.selectedProject}
	result={gameStore.project.result}
	votes={gameStore.project.votes}
	isAdmin={roomStore.isAdmin}
	onClose={handleProjectResultClose}
/>

<JailConfirmDialog
	bind:open={showJailConfirm}
	playerName={jailTargetName}
	playerState={gameStore.playerStates[jailTargetId] ?? null}
	onConfirm={handleConfirmJail}
	onCancel={() => { showJailConfirm = false; }}
/>

<NightActionDialog
	bind:open={showNightAction}
	maxSteal={nightActionRequest?.maxSteal ?? 0}
	onSubmit={handleNightActionSubmit}
	onClose={() => { showNightAction = false; gameStore.closeNightAction(); }}
/>

<CoaInboxDialog
	bind:open={showCoaInbox}
	inbox={gameStore.coaInbox}
	onClose={() => { showCoaInbox = false; gameStore.closeCoaInbox(); }}
/>

<WinDialog
	bind:open={showWin}
	winResult={gameStore.winCondition}
	onClose={() => { showWin = false; }}
/>

<ChangeRoleDialog
	bind:open={showChangeRole}
	playerRoles={gameStore.playerRoles}
	onChangeRole={handleChangeRole}
	onClose={() => { showChangeRole = false; }}
/>

<AdminTransferDialog
	bind:open={showTransferDialog}
	targetName={transferTargetName}
	onConfirm={confirmTransferAdmin}
	onCancel={() => { showTransferDialog = false; }}
/>

{#if isJailed && myPlayerState && localRole}
	<JailedScreen
		playerState={myPlayerState}
		roleName={localRole.name}
		year={gameStore.trackers.year}
	/>
{/if}

{#if isInitializing || roomStore.isReconnecting || isTransferring}
	<div class="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
		<Loader2 class="h-8 w-8 animate-spin text-primary" />
		<div class="text-center">
			<h2 class="text-lg font-medium">
				{#if isTransferring}
					Transferring admin role...
				{:else if roomStore.isReconnecting}
					Reconnecting to room...
				{:else}
					Joining room...
				{/if}
			</h2>
			<p class="text-sm text-muted-foreground">Room code: {code}</p>
			{#if roomStore.isReconnecting && !roomStore.isAdmin}
				<p class="mt-2 text-xs text-muted-foreground">Host may be restarting. Retrying automatically...</p>
			{/if}
		</div>
	</div>
{:else}
	<div class="min-h-screen bg-background">
		<header class="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
			<div class="container mx-auto flex h-auto min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-2">
				<div class="flex items-center gap-2 min-w-0">
					<Button variant="ghost" size="icon" class="shrink-0" href="/" onclick={handleLeaveRoom}>
						<ArrowLeft class="h-5 w-5" />
					</Button>
					<div class="flex flex-wrap items-center gap-1.5 min-w-0">
						<span class="font-mono text-sm font-bold">{code}</span>
						{#if roomStore.isAdmin}
							<span class="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
								<Crown class="h-3 w-3" />
								Admin
							</span>
						{/if}
						{#if gameStore.presidentName}
							<span class="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600 truncate max-w-40">
								<Star class="h-3 w-3 shrink-0" />
								<span class="truncate">Pres: {gameStore.presidentName}</span>
							</span>
						{/if}
						{#if gameStore.trackers.year > 0 && gameStore.phase !== 'lobby'}
							<span class="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-500">
								Year {gameStore.trackers.year}
							</span>
						{/if}
						<ConnectionStatus
							status={roomStore.connectionStatus}
							connectedPeers={peerService.connectedPeersCount}
						/>
					</div>
				</div>
				<div class="flex items-center gap-2 shrink-0">
					{#if gameStore.phase !== 'lobby' && gameStore.localRole && !roomStore.isAdmin}
						<Button variant="outline" size="sm" class="gap-1.5" onclick={handleViewRole}>
							<Eye class="h-4 w-4" />
							<span class="hidden sm:inline">View Role</span>
						</Button>
					{/if}
					{#if isCoa && gameStore.coaInbox.length > 0}
						<Button variant="outline" size="sm" class="gap-1.5 text-blue-500 border-blue-500/30" onclick={() => { showCoaInbox = true; }}>
							<FileText class="h-4 w-4" />
							<span class="hidden sm:inline">Inbox ({gameStore.coaInbox.length})</span>
						</Button>
					{/if}
					<Button variant="outline" size="sm" class="gap-1.5" onclick={handleLeaveRoom}>
						<LogOut class="h-4 w-4" />
						<span class="hidden sm:inline">Leave</span>
					</Button>
				</div>
			</div>
		</header>

		<main class="container mx-auto px-4 py-4 sm:py-6">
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
									Game in Progress — Year {gameStore.trackers.year}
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

										<!-- Admin Tracker Panel -->
										<AdminTrackerPanel
											trackers={gameStore.trackers}
											playerStates={gameStore.playerStates}
											playerRoles={gameStore.playerRoles}
											onAnnounceKaban={handleAnnounceKaban}
											onAdvanceYear={handleAdvanceYear}
											onSendAudit={handleSendAuditToCoa}
										/>

										<!-- Project Controls -->
										<div class="rounded-lg border p-4 space-y-3">
											<h4 class="font-medium flex items-center gap-2">
												<Briefcase class="h-4 w-4" />
												Project Management
											</h4>
											{#if gameStore.project.phase === 'idle'}
												<Button
													class="w-full gap-2"
													onclick={handleInitiateProject}
													disabled={!gameStore.presidentId}
												>
													<Briefcase class="h-4 w-4" />
													Start Project Selection
												</Button>
												{#if !gameStore.presidentId}
													<p class="text-xs text-muted-foreground text-center">Assign a President first to start a project.</p>
												{/if}
											{:else if gameStore.project.phase === 'president-selecting'}
												<div class="space-y-2">
													<p class="text-xs text-muted-foreground">President is choosing. Override by selecting a project below:</p>
													{#each [gameStore.project.smallProject, gameStore.project.largeProject].filter(Boolean) as card (card!.id)}
														<div class="rounded-lg border p-3 space-y-1 text-sm">
															<div class="flex items-center justify-between gap-2">
																<span class="font-medium">{card!.name}</span>
																<span class="text-xs text-muted-foreground capitalize">{card!.size}</span>
															</div>
															<div class="text-xs text-muted-foreground flex flex-wrap gap-x-3">
																<span>Cost: {card!.cost}</span>
																<span>Kickback: {card!.kickback}</span>
																<span>Committee: {card!.committeeSize}</span>
															</div>
															<Button
																variant="outline" size="sm"
																class="w-full mt-1"
																onclick={() => gameStore.selectProject(card!.id)}
															>
																Select for President
															</Button>
														</div>
													{/each}
												</div>
											{:else if gameStore.project.phase === 'committee-selection'}
												<div class="space-y-2">
													<div class="rounded-lg bg-muted/50 p-3 text-sm">
														<span class="font-medium">{gameStore.project.selectedProject?.name}</span>
														<span class="text-muted-foreground"> — Committee size: {gameStore.project.selectedProject?.committeeSize}</span>
													</div>
													<Button class="w-full gap-2" onclick={() => { showCommitteeSelection = true; }}>
														<Briefcase class="h-4 w-4" />
														Select Committee Members
													</Button>
												</div>
											{:else if gameStore.project.phase === 'committee-alerted'}
												<div class="space-y-2">
													<div class="rounded-lg bg-muted/50 p-3 text-sm">
														<span class="font-medium">{gameStore.project.selectedProject?.name}</span>
														<span class="text-muted-foreground"> — Committee alerted ({gameStore.project.committeeIds.length} members)</span>
													</div>
													<Button class="w-full gap-2" onclick={handleInitiateVoting}>
														<Briefcase class="h-4 w-4" />
														Start Voting
													</Button>
												</div>
											{:else if gameStore.project.phase === 'voting'}
												<div class="space-y-2">
													<div class="rounded-lg bg-muted/50 p-3 text-sm">
														<span class="font-medium">{gameStore.project.selectedProject?.name}</span>
													</div>
													<div class="flex items-center gap-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
														<Loader2 class="h-4 w-4 animate-spin" />
														Votes: {gameStore.project.votes.length} / {gameStore.project.committeeIds.length}
													</div>
												</div>
											{:else if gameStore.project.phase === 'resolved'}
												<div class="rounded-lg p-3 text-sm text-center {gameStore.project.result === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}">
													<span class="font-semibold">
														{gameStore.project.selectedProject?.name}: {gameStore.project.result === 'success' ? 'Succeeded' : 'Failed'}
													</span>
												</div>
											{/if}
										</div>

										<!-- Night Actions (Admin) -->
										<div class="rounded-lg border p-4 space-y-4">
											<h4 class="font-medium flex items-center gap-2">
												<Moon class="h-4 w-4 text-indigo-400" />
												Night Actions
											</h4>

											<!-- Auto Jail -->
											<div class="space-y-1.5">
												<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Auto Jail — Good Politician</p>
												<p class="text-xs text-muted-foreground">Costs {gameStore.autoJailCost} from Public Spending ({gameStore.trackers.publicSpending} available)</p>
												<div class="flex gap-2">
													<select bind:value={adminAutoJailTarget} class="flex-1 rounded-md border bg-background px-3 py-1.5 text-sm">
														<option value="">— Select target —</option>
														{#each gameStore.playerRoles.filter((pr) => gameStore.playerStates[pr.participantId]?.status === 'active') as pr (pr.participantId)}
															<option value={pr.participantId}>{pr.participantName}</option>
														{/each}
													</select>
													<Button
														variant="outline" size="sm"
														class="gap-1.5 text-amber-600 border-amber-500/30 shrink-0"
														disabled={!adminAutoJailTarget || gameStore.trackers.publicSpending < gameStore.autoJailCost}
														onclick={handleAdminAutoJail}
													>
														<Shield class="h-4 w-4" />
														Execute
													</Button>
												</div>
											</div>

											<!-- Tokhang -->
											<div class="space-y-1.5">
												<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tokhang — Corrupt Politician</p>
												<p class="text-xs text-muted-foreground">Costs {gameStore.hitmanCost} from Corruption Fund ({gameStore.trackers.corruptionFund} available)</p>
												<div class="flex gap-2">
													<select bind:value={adminTokhangTarget} class="flex-1 rounded-md border bg-background px-3 py-1.5 text-sm">
														<option value="">— Select target —</option>
														{#each gameStore.playerRoles.filter((pr) => gameStore.playerStates[pr.participantId]?.status === 'active') as pr (pr.participantId)}
															<option value={pr.participantId}>{pr.participantName}</option>
														{/each}
													</select>
													<Button
														variant="outline" size="sm"
														class="gap-1.5 text-red-600 border-red-500/30 shrink-0"
														disabled={!adminTokhangTarget || gameStore.trackers.corruptionFund < gameStore.hitmanCost}
														onclick={handleAdminTokhang}
													>
														<UserX class="h-4 w-4" />
														Execute
													</Button>
												</div>
											</div>

											<!-- Suhol -->
											<div class="space-y-1.5">
												<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Suhol — Corrupt Politician</p>
												<p class="text-xs text-muted-foreground">Costs {BALANCE.SILENCE_COA_COST} from Corruption Fund. Silences COA this round.</p>
												<Button
													variant="outline" size="sm"
													class="w-full gap-1.5 text-orange-600 border-orange-500/30"
													disabled={gameStore.trackers.corruptionFund < BALANCE.SILENCE_COA_COST || gameStore.coaSilencedThisYear}
													onclick={handleAdminSuhol}
												>
													{gameStore.coaSilencedThisYear ? 'COA already silenced this year' : `Suhol COA (costs ${BALANCE.SILENCE_COA_COST})`}
												</Button>
											</div>
										</div>

										<!-- Role Distribution -->
										<div class="space-y-2">
											<h4 class="font-medium">Role Distribution</h4>
											<div class="grid gap-2 sm:grid-cols-2">
												{#each gameStore.playerRoles as playerRole}
													{@const ps = gameStore.playerStates[playerRole.participantId]}
													<div class="flex items-center justify-between rounded-lg border p-3 text-sm
														{playerRole.participantId === gameStore.presidentId ? 'border-amber-500/50 bg-amber-500/5' : ''}
														{ps?.status === 'suspended' ? 'opacity-60 border-amber-300' : ''}
														{ps?.status === 'eliminated' ? 'opacity-40 border-red-300 bg-red-500/5' : ''}
													">
														<div class="flex items-center gap-2 min-w-0">
															{#if playerRole.participantId === gameStore.presidentId}
																<Star class="h-3.5 w-3.5 shrink-0 text-amber-500" />
															{/if}
															{#if ps?.status === 'suspended'}
																<Shield class="h-3.5 w-3.5 shrink-0 text-amber-400" />
															{/if}
															{#if ps?.status === 'eliminated'}
																<UserX class="h-3.5 w-3.5 shrink-0 text-red-400" />
															{/if}
															<span class="font-medium truncate">{playerRole.participantName}</span>
															{#if ps?.strikes > 0}
																<span class="shrink-0 text-xs text-amber-500">★{ps.strikes}</span>
															{/if}
														</div>
														<div class="flex items-center gap-1.5 shrink-0">
															<span class="text-muted-foreground text-xs">{playerRole.role.name}</span>
															{#if ps?.status === 'suspended'}
																<span class="text-xs text-amber-500">(Jail {ps.jailYearsRemaining}yr)</span>
															{:else if ps?.status === 'eliminated'}
																<span class="text-xs text-red-400">(Out)</span>
															{/if}
															{#if ps?.status !== 'eliminated'}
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
																			<button
																				class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-amber-500/10 text-amber-600 transition-colors text-left"
																				onclick={() => handleOpenJail(playerRole.participantId, playerRole.participantName)}
																			>
																				<Shield class="h-4 w-4" />
																				{ps?.strikes === 1 ? 'Eliminate (Strike 2)' : 'Jail (Strike 1)'}
																			</button>
																			<button
																				class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-amber-500/10 text-amber-500 transition-colors text-left"
																				onclick={() => { showChangeRole = true; }}
																			>
																				<FlaskConical class="h-4 w-4" />
																				Change Role
																			</button>
																			<button
																				class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-blue-500/10 text-blue-500 transition-colors text-left"
																				onclick={() => handleTransferAdmin(playerRole.participantId)}
																				disabled={isTransferring}
																			>
																				<ArrowRightLeft class="h-4 w-4" />
																				Transfer Admin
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
															{/if}
														</div>
													</div>
												{/each}
											</div>
										</div>
									</div>
								{:else if gameStore.localRole}
									<div class="space-y-4">
										<RoleCard role={gameStore.localRole} />

										<!-- Role-scoped tracker strip -->
										<TrackerStrip
											trackers={gameStore.trackers}
											showPublic={isGoodPolitician}
											showCorrupt={isCorrupt}
											label={isGoodPolitician ? 'Your Progress' : isCorrupt ? 'Corruption Fund' : ''}
										/>

										{#if isLocalPresident}
											<PresidentCard />
										{/if}

										<!-- COA silenced banner -->
										{#if isCoa && gameStore.coaSilencedThisYear}
											<div class="rounded-lg border border-red-400/50 bg-red-500/10 p-3 text-sm text-red-500 font-medium">
												You have been <strong>silenced</strong> this round. You cannot speak during Discussion.
											</div>
										{/if}

										{#if gameStore.project.phase !== 'idle'}
											<div class="rounded-lg border p-4 space-y-2">
												<h4 class="font-medium flex items-center gap-2">
													<Briefcase class="h-4 w-4" />
													Project Status
												</h4>
												{#if gameStore.project.phase === 'president-selecting' && isLocalPresident}
													<p class="text-sm text-amber-500 font-medium">You are selecting a project. Check the dialog.</p>
												{:else if gameStore.project.phase === 'president-selecting'}
													<p class="text-sm text-muted-foreground">The President is selecting a project...</p>
												{:else if gameStore.project.phase === 'committee-alerted' && gameStore.project.selectedProject}
													{@const isOnCommittee = gameStore.project.committeeIds.includes(localId)}
													{#if isOnCommittee}
														<div class="rounded-lg bg-blue-500/10 p-3 text-sm text-blue-500">
															<p class="font-medium">You are on the committee!</p>
															<p class="mt-1">Project: {gameStore.project.selectedProject.name}</p>
															<p>Waiting for moderator to start voting...</p>
														</div>
													{:else}
														<p class="text-sm text-muted-foreground">A committee has been selected. Waiting for voting...</p>
													{/if}
												{:else if gameStore.project.phase === 'voting'}
													<p class="text-sm text-muted-foreground">Committee is voting on the project...</p>
												{:else if gameStore.project.phase === 'committee-selection'}
													<p class="text-sm text-muted-foreground">Moderator is selecting the committee...</p>
												{/if}
											</div>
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
						onTransferAdmin={roomStore.isAdmin ? (id) => handleTransferAdmin(id) : undefined}
					/>
				</div>
			</div>
		</main>
	</div>
{/if}
