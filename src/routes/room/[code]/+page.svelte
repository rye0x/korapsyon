<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { wsClient as peerService } from '$lib/services/ws-client.svelte';
	import RoomCodeDisplay from '$lib/components/RoomCodeDisplay.svelte';
	import GameHeader from '$lib/components/GameHeader.svelte';
	import AdminRoleDistributionPanel from '$lib/components/AdminRoleDistributionPanel.svelte';
	import SendMessageDialog from '$lib/components/SendMessageDialog.svelte';
	import IncomingMessageDialog from '$lib/components/IncomingMessageDialog.svelte';
	import PresidentRevealDialog from '$lib/components/PresidentRevealDialog.svelte';
	import ProjectSelectionDialog from '$lib/components/ProjectSelectionDialog.svelte';
	import JailConfirmDialog from '$lib/components/JailConfirmDialog.svelte';
	import AdminAuditLogPanel from '$lib/components/AdminAuditLogPanel.svelte';
	import { snapshotStore } from '$lib/stores/game-snapshots.svelte';
	import WinDialog from '$lib/components/WinDialog.svelte';
	import { Toaster } from '$lib/components/ui/sonner';
	import { toast } from 'svelte-sonner';
	import ChangeRoleDialog from '$lib/components/ChangeRoleDialog.svelte';
	import AdminTransferDialog from '$lib/components/AdminTransferDialog.svelte';
	import SpectatorView from '$lib/components/SpectatorView.svelte';
	import PhaseBanner from '$lib/components/PhaseBanner.svelte';
	import SkyBackdrop from '$lib/components/SkyBackdrop.svelte';
	import LobbyView from '$lib/components/game/LobbyView.svelte';
	import ModeratorDesk, { type ModeratorActions } from '$lib/components/game/ModeratorDesk.svelte';
	import PlayerTable from '$lib/components/game/PlayerTable.svelte';
	import PrivateFile from '$lib/components/game/PrivateFile.svelte';
	import { spectatorStore } from '$lib/stores/spectator.svelte';
	import type {
		CinematicOverlay,
		ProjectCard,
		CommitteeVote,
		VoteChoice,
		ProjectPhase,
		PlayerGameState,
		WinResult,
		CoaReport,
		RoleType,
		Role
	} from '$lib/types/game';
	import type { SpectatorEvent } from '$lib/services/peer-types';
	import Loader2 from '@lucide/svelte/icons/loader-2';

	const code = $derived(page.params.code);
	let isInitializing = $state(true);
	let showSendMessageDialog = $state(false);
	let sendMessageTargetId = $state('');
	let sendMessageTargetName = $state('');
	let showIncomingMessage = $state(false);
	let showPresidentDialog = $state(false);

	// Project system state
	let showProjectSelection = $state(false);
	/** The project this player has voted on. The server does not echo their own vote. */
	let votedKey = $state<string | null>(null);

	// New feature state
	let showJailConfirm = $state(false);
	let jailTargetId = $state('');
	let jailTargetName = $state('');
	let showFile = $state(false);
	let fileNews = $state(false);
	let showWin = $state(false);
	let showChangeRole = $state(false);
	let showTransferDialog = $state(false);
	let transferTargetId = $state('');
	let transferTargetName = $state('');
	let isTransferring = $state(false);
	let protectedId = $state<string | null>(null);

	// The win screen opens itself once per win. After that the user can close it for good;
	// a new win, or a fresh page, opens it again.
	let winShown = $state(false);
	let projectSelectionAutoOpened = $state(false);

	// Local banner overlay for players receiving phase-banner/intro events
	let playerBannerOverlay = $state<CinematicOverlay | null>(null);
	let bannerClearTimer: ReturnType<typeof setTimeout> | null = null;

	function showPlayerBanner(overlay: CinematicOverlay, durationMs = 5000): void {
		if (bannerClearTimer) clearTimeout(bannerClearTimer);
		playerBannerOverlay = overlay;
		bannerClearTimer = setTimeout(() => {
			playerBannerOverlay = null;
		}, durationMs);
	}

	const isSpectator = $derived(roomStore.localParticipant?.isSpectator === true);

	const isLocalPresident = $derived(
		gameStore.presidentId != null && gameStore.presidentId === roomStore.localParticipant?.id
	);

	const localId = $derived(roomStore.localParticipant?.id ?? '');
	const localRole = $derived(gameStore.localRole);
	const isCoa = $derived(localRole?.type === 'coa');

	const projectKey = $derived(
		`${gameStore.trackers.year}:${gameStore.project.selectedProject?.id ?? ''}:${gameStore.project.committeeIds.join()}`
	);
	// Whether the local player has already cast their committee vote this round.
	const hasVotedLocally = $derived(
		votedKey === projectKey || gameStore.project.votes.some((v) => v.participantId === localId)
	);
	// The storm from the title screen lasts until the first morning.
	const isNight = $derived(gameStore.phase !== 'day');

	$effect(() => {
		document.documentElement.classList.add('dark');
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0a0e12');
	});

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
			},
			onCommitteeAlert: (payload) => {
				gameStore.receiveCommitteeAlert(payload.project as ProjectCard, payload.committeeIds);
			},
			onVoteRequest: (payload) => {
				gameStore.receiveVoteRequest(payload.project as ProjectCard);
			},
			onVoteSubmitted: (payload) => {
				gameStore.receiveVoteSubmitted({
					participantId: payload.participantId,
					participantName: payload.participantName,
					vote: payload.vote as VoteChoice
				});
			},
			onProjectResolved: (payload) => {
				gameStore.receiveProjectResolved(
					payload.project as ProjectCard,
					payload.result as 'success' | 'failure',
					payload.votes as CommitteeVote[]
				);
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
				const p = raw as {
					participantId: string;
					playerStates: Record<string, PlayerGameState>;
					reason: string;
				};
				gameStore.receivePlayerJailed(p.participantId, p.playerStates);
				if (roomStore.isAdmin) {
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
				}
			},
			onCoaAudit: (raw: unknown) => {
				const p = raw as { report: CoaReport };
				gameStore.receiveCoaAudit(p.report);
				gameStore.closeCoaInbox();
				fileNews = true;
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
				const p = raw as {
					year: number;
					kabanNgBayan: number;
					playerStates: Record<string, PlayerGameState>;
				};
				gameStore.receiveYearAdvanced(p.year, p.kabanNgBayan, p.playerStates);
				toast.info(`Year ${p.year} has begun`);
			},
			onCoaSilenced: (_raw: unknown) => {
				gameStore.receiveCoaSilenced();
				if (isCoa) fileNews = true;
			},
			onRoleChanged: (raw: unknown) => {
				const p = raw as { role: Role };
				gameStore.receiveRoleChanged(p.role);
				if (!roomStore.isAdmin) {
					fileNews = true;
					toast.info('Your role has changed. Look at your card.');
				}
			},
			onAdminTransfer: (raw: unknown) => {
				if (isSpectator) return;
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
				if (isSpectator) return;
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
			},
			onSpectatorSync: (raw: unknown) => {
				if (!isSpectator) return;
				const p = raw as {
					gameState: import('$lib/types/game').ExportedGameState;
					lastEvent?: SpectatorEvent;
				};
				if (p.gameState && p.gameState.phase !== 'lobby') {
					gameStore.importGameState(p.gameState);
				}
				if (p.lastEvent) {
					spectatorStore.enqueue(p.lastEvent);
				}
			},
			onSpectatorEvent: (event: SpectatorEvent) => {
				if (!isSpectator) return;
				spectatorStore.enqueue(event);
			},
			onPhaseBanner: (payload: { phase: 'day' | 'night'; year: number }) => {
				gameStore.setPhase(payload.phase);
				if (isSpectator) return;
				showPlayerBanner({ type: 'phase-banner', phase: payload.phase, year: payload.year });
			},
			onIntroSlide: (_payload: unknown) => {
				/* players don't see team reveal */
			},
			onIntroCountdown: (_payload: unknown) => {
				/* players don't see intro countdown */
			}
		});

		roomStore.setGameStateGetter(() => {
			if (gameStore.phase === 'lobby') return null;
			return gameStore.exportGameState();
		});

		roomStore.setLastSpectatorEventGetter(() => gameStore.getLastSpectatorEvent());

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
			} catch {
				/* best effort during unload */
			}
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
	 *
	 *  IMPORTANT: do NOT destroy on every `pagehide`. On iOS Safari and Android
	 *  Chrome, `pagehide` fires whenever the user switches apps, locks the
	 *  screen, or pulls-to-refresh — even though the page is still alive in
	 *  bfcache and the DataChannel is recoverable. Destroying there caused the
	 *  cascade the user reported: any momentary backgrounding kicked the
	 *  player and forced a full rejoin. We only tear down when the page is
	 *  truly unloading (`event.persisted === false`), which Safari does set
	 *  reliably on real navigations. */
	$effect(() => {
		if (!browser || roomStore.isAdmin) return;
		const onBeforeUnload = () => {
			try {
				peerService.destroy();
			} catch {
				/* best effort during unload */
			}
		};
		const onPageHide = (event: PageTransitionEvent) => {
			if (event.persisted) return;
			try {
				peerService.destroy();
			} catch {
				/* best effort during unload */
			}
		};
		window.addEventListener('beforeunload', onBeforeUnload);
		window.addEventListener('pagehide', onPageHide);
		return () => {
			window.removeEventListener('beforeunload', onBeforeUnload);
			window.removeEventListener('pagehide', onPageHide);
		};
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
		if (gameStore.winCondition && !winShown) {
			showWin = true;
			winShown = true;
		} else if (!gameStore.winCondition) {
			// Win cleared (new game / reset) — allow it to show again next time.
			winShown = false;
		}
	});

	// Re-show project dialogs after session restore
	$effect(() => {
		const phase = gameStore.project.phase;
		if (phase === 'president-selecting' && isLocalPresident) {
			// Auto-open once per selection episode so the President can close it to
			// look at the board and re-open via the "Resume selection" button.
			if (!projectSelectionAutoOpened) {
				showProjectSelection = true;
				projectSelectionAutoOpened = true;
			}
		} else {
			if (phase !== 'president-selecting') showProjectSelection = false;
			projectSelectionAutoOpened = false;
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

	function handleStartGame(roleAssignments?: Array<{ participantId: string; roleType: RoleType }>) {
		const success = gameStore.startGame(roleAssignments);
		if (success) {
			toast.success('Game started! Roles have been assigned.');
		} else {
			toast.error('Failed to start game. Check player count.');
		}
	}

	function handleMakePresident(participantId: string) {
		gameStore.setPresident(participantId);
	}

	function handleEndPresidency() {
		gameStore.endPresidency();
		toast.info('Presidency has ended');
	}

	function handleOpenSendMessage(participantId: string, participantName: string) {
		sendMessageTargetId = participantId;
		sendMessageTargetName = participantName;
		showSendMessageDialog = true;
	}

	function handleKickFromMain(participantId: string) {
		roomStore.kickParticipant(participantId);
	}

	function handleOpenJail(participantId: string, participantName: string) {
		jailTargetId = participantId;
		jailTargetName = participantName;
		showJailConfirm = true;
	}

	function handleConfirmJail() {
		showJailConfirm = false;
		jail(jailTargetId, jailTargetName);
	}

	/** The Lawyer's protection stops every way of jailing or removing a player this year. */
	function isProtected(targetId: string, targetName: string): boolean {
		if (targetId !== protectedId) return false;
		toast.error(`The Lawyer protects ${targetName} this year.`);
		return true;
	}

	function jail(targetId: string, targetName: string) {
		if (isProtected(targetId, targetName)) return;
		snapshotStore.takeSnapshot(gameStore.exportGameState(), `Jail: ${targetName}`);
		const success = gameStore.jailPlayer(targetId);
		if (success) {
			const ps = gameStore.playerStates[targetId];
			if (ps?.status === 'eliminated') {
				gameStore.logAction(`${targetName} permanently eliminated`, 'jail');
				toast.error(`${targetName} has been permanently eliminated!`);
			} else {
				gameStore.logAction(`${targetName} jailed (Strike ${ps?.strikes ?? 1})`, 'jail');
				toast.warning(`${targetName} has been jailed (Strike ${ps?.strikes ?? 1})`);
			}
		} else {
			snapshotStore.popLatest();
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
		if (!success) {
			toast.error('Could not initiate project selection.');
		}
	}

	function handleProjectSelect(projectId: string) {
		showProjectSelection = false;
		gameStore.selectProject(projectId);
	}

	function handleResendProjectSelection() {
		const success = gameStore.resendProjectSelection();
		if (success) {
			toast.success('Selection re-sent to the President.');
		} else {
			toast.error('Could not re-send the project selection.');
		}
	}

	function handleUndoProjectSelection() {
		const success = gameStore.undoProjectSelection();
		if (success) {
			toast.success('Selection undone. President can re-select.');
		} else {
			toast.error('Could not undo the project selection.');
		}
	}

	function handleCommitteeConfirm(memberIds: string[]) {
		if (peerService.status !== 'connected') {
			toast.error('Not connected. Choose the committee again once you are back online.');
			return;
		}
		const project = gameStore.project.selectedProject;
		const success = gameStore.setCommittee(memberIds);
		if (success && project) {
			// The server alerts only the members, so record the committee here. Without
			// it the moderator cannot count votes or vote on someone's behalf.
			gameStore.receiveCommitteeAlert(project, memberIds);
		} else {
			toast.error('Failed to set committee.');
		}
	}

	function handleInitiateVoting() {
		const success = gameStore.initiateVoting();
		if (!success) {
			toast.error('Could not start voting.');
		}
	}

	function handleVoteSubmit(vote: VoteChoice) {
		if (peerService.status !== 'connected') {
			toast.error('Not connected. Vote again once you are back online.');
			return;
		}
		gameStore.submitVote(vote);
		votedKey = projectKey;
	}

	// --- Admin ability execution ---
	function handleAdminAutoJail(targetId: string) {
		const name =
			gameStore.playerRoles.find((r) => r.participantId === targetId)?.participantName ?? 'Player';
		if (isProtected(targetId, name)) return;
		snapshotStore.takeSnapshot(gameStore.exportGameState(), `Auto Jail: ${name}`);
		const success = gameStore.executeAutoJail(targetId);
		if (success) {
			gameStore.logAction(`Auto Jail: ${name}`, 'jail');
			toast.warning(`Auto Jail executed on ${name}.`);
		} else {
			snapshotStore.popLatest();
			toast.error(`Not enough Public Spending (need ${gameStore.autoJailCost}).`);
		}
	}

	function handleAdminTokhang(targetId: string) {
		const name =
			gameStore.playerRoles.find((r) => r.participantId === targetId)?.participantName ?? 'Player';
		if (isProtected(targetId, name)) return;
		snapshotStore.takeSnapshot(gameStore.exportGameState(), `Tokhang: ${name}`);
		const success = gameStore.applyHitman(targetId);
		if (success) {
			gameStore.logAction(`Tokhang: ${name} eliminated`, 'ability');
			toast.error(`Tokhang executed — ${name} permanently eliminated.`);
		} else {
			snapshotStore.popLatest();
			toast.error('Tokhang failed — not enough Corruption Fund or target unavailable.');
		}
	}

	// The new totals arrive from the server later, so the amount is passed in.
	function handleNakaw(amount: number) {
		snapshotStore.takeSnapshot(gameStore.exportGameState(), 'Nakaw');
		gameStore.executeNakaw(true);
		gameStore.logAction(`Nakaw: ${amount} stolen from Kaban`, 'steal');
		toast.success(`${amount} stolen from the Kaban.`);
	}

	function handleAdminSuhol() {
		snapshotStore.takeSnapshot(gameStore.exportGameState(), 'Suhol');
		const success = gameStore.applySilenceCoa();
		if (success) {
			gameStore.logAction('Suhol: the COA is silenced', 'ability');
			toast.warning('The COA is silenced this year.');
		} else {
			snapshotStore.popLatest();
			toast.error('Suhol failed. The Corruption Fund is too low.');
		}
	}

	// --- COA ---
	function handleSendAuditToCoa(): boolean {
		if (peerService.status !== 'connected' || !gameStore.sendAuditToCoa()) {
			toast.error('Could not send the audit. Try again once you are back online.');
			return false;
		}
		return true;
	}

	// --- Phase transitions ---
	function handleEnterDayPhase() {
		gameStore.enterDayPhase();
	}

	function handleEnterNightPhase() {
		gameStore.enterNightPhase();
	}

	// --- Year advancement ---
	function handleAdvanceYear() {
		const fromYear = gameStore.trackers.year;
		snapshotStore.takeSnapshot(gameStore.exportGameState(), `Year ${fromYear} → ${fromYear + 1}`);
		gameStore.advanceYear();
		gameStore.logAction(`Year ${fromYear} → ${gameStore.trackers.year}`, 'year');
		toast.success(`Advanced to Year ${gameStore.trackers.year}`);
	}

	// --- Undo last action ---
	function handleUndo() {
		const snap = snapshotStore.popLatest();
		if (!snap) return;
		gameStore.importGameState(snap.state);
		gameStore.logAction(`Undid: ${snap.label}`, 'ability');
		peerService.broadcast({
			type: 'state-sync',
			payload: { gameState: snap.state, localRole: null, participants: roomStore.participants },
			timestamp: Date.now()
		});
		toast.success(`Undid: ${snap.label}`);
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
			const name =
				gameStore.playerRoles.find((r) => r.participantId === participantId)?.participantName ??
				'Player';
			toast.success(`Role changed for ${name}`);
		} else {
			toast.error('Failed to change role.');
		}
	}

	// --- Admin Transfer ---
	function handleTransferAdmin(participantId: string) {
		const targetName = roomStore.participants.find((p) => p.id === participantId)?.name ?? 'Player';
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

	const actions: ModeratorActions = {
		enterNight: handleEnterNightPhase,
		enterDay: handleEnterDayPhase,
		announceKaban: handleAnnounceKaban,
		advanceYear: handleAdvanceYear,
		sendAudit: handleSendAuditToCoa,
		steal: handleNakaw,
		skipSteal: () => gameStore.logAction('Nakaw: no steal this year', 'steal'),
		silenceCoa: handleAdminSuhol,
		tokhang: handleAdminTokhang,
		autoJail: handleAdminAutoJail,
		jail,
		makePresident: handleMakePresident,
		startProject: handleInitiateProject,
		chooseForPresident: (id) => gameStore.selectProject(id),
		resendProject: handleResendProjectSelection,
		undoProject: handleUndoProjectSelection,
		setCommittee: handleCommitteeConfirm,
		startVoting: handleInitiateVoting,
		castVote: (id, vote) => gameStore.adminCastVote(id, vote),
		closeProject: () => gameStore.resetProject(),
		undo: handleUndo
	};

	function openFile() {
		fileNews = false;
		showFile = true;
	}
</script>

{#if !isSpectator}<Toaster position={roomStore.isAdmin ? 'bottom-left' : 'top-center'} />{/if}

<!-- Phase titles for the moderator, then for the players, who get them by message. -->
{#if !isSpectator && gameStore.cinematicOverlay}
	<PhaseBanner overlay={gameStore.cinematicOverlay} />
{/if}
{#if !isSpectator && !roomStore.isAdmin && playerBannerOverlay}
	<PhaseBanner overlay={playerBannerOverlay} />
{/if}

<SendMessageDialog
	bind:open={showSendMessageDialog}
	targetId={sendMessageTargetId}
	targetName={sendMessageTargetName}
	onSend={handleSendMessage}
	onClose={() => (showSendMessageDialog = false)}
/>
<IncomingMessageDialog
	bind:open={showIncomingMessage}
	message={gameStore.incomingMessage}
	onDismiss={handleDismissIncomingMessage}
/>
<PresidentRevealDialog bind:open={showPresidentDialog} onClose={handleClosePresidentReveal} />
<ProjectSelectionDialog bind:open={showProjectSelection} onSelect={handleProjectSelect} />
<JailConfirmDialog
	bind:open={showJailConfirm}
	playerName={jailTargetName}
	playerState={gameStore.playerStates[jailTargetId] ?? null}
	onConfirm={handleConfirmJail}
	onCancel={() => (showJailConfirm = false)}
/>
<PrivateFile
	bind:open={showFile}
	role={gameStore.localRole}
	trackers={gameStore.trackers}
	isPresident={isLocalPresident}
	reports={gameStore.coaInbox}
	isSilenced={gameStore.coaSilencedThisYear}
/>
<WinDialog
	bind:open={showWin}
	winResult={gameStore.winCondition}
	onClose={() => (showWin = false)}
/>
<ChangeRoleDialog
	bind:open={showChangeRole}
	playerRoles={gameStore.playerRoles}
	onChangeRole={handleChangeRole}
	onClose={() => (showChangeRole = false)}
/>
<AdminTransferDialog
	bind:open={showTransferDialog}
	targetName={transferTargetName}
	onConfirm={confirmTransferAdmin}
	onCancel={() => (showTransferDialog = false)}
/>

{#if isSpectator}
	<SpectatorView />
{:else}
	<main class="room" class:in-game={gameStore.phase !== 'lobby'}>
		<SkyBackdrop {isNight} />

		{#if isInitializing || roomStore.isReconnecting || isTransferring}
			<div class="waiting" role="status">
				<Loader2 class="size-8 animate-spin" />
				<h1 class="text-4xl">
					{#if isTransferring}
						Changing moderator…
					{:else if roomStore.isReconnecting}
						Reconnecting to room…
					{:else}
						Joining room…
					{/if}
				</h1>
				<p class="figure text-xl">{code}</p>
				{#if roomStore.isReconnecting && !roomStore.isAdmin}
					<p>The moderator may be restarting. This retries on its own.</p>
				{/if}
			</div>
		{:else}
			<GameHeader {code} onLeaveRoom={handleLeaveRoom} />

			{#if gameStore.phase === 'lobby'}
				<LobbyView code={code ?? ''} onStart={handleStartGame} onTransfer={handleTransferAdmin} />
			{:else if roomStore.isAdmin}
				<ModeratorDesk code={code ?? ''} {actions} bind:protectedId>
					{#snippet players()}
						<AdminRoleDistributionPanel
							{isTransferring}
							onMakePresident={handleMakePresident}
							onEndPresidency={handleEndPresidency}
							onSendMessage={handleOpenSendMessage}
							onJail={handleOpenJail}
							onOpenChangeRole={() => (showChangeRole = true)}
							onTransferAdmin={handleTransferAdmin}
							onKick={handleKickFromMain}
						/>
					{/snippet}
					{#snippet log()}
						<AdminAuditLogPanel audits={gameStore.audits} gameLog={gameStore.gameLog} />
					{/snippet}
					{#snippet room()}
						{#if code}<RoomCodeDisplay {code} />{/if}
					{/snippet}
				</ModeratorDesk>
			{:else}
				<PlayerTable
					hasVoted={hasVotedLocally}
					{fileNews}
					onVote={handleVoteSubmit}
					onChooseProject={() => (showProjectSelection = true)}
					onOpenFile={openFile}
					onCardSeen={() => gameStore.showRoleReveal && gameStore.closeRoleReveal()}
				/>
			{/if}
		{/if}
	</main>
{/if}

<style>
	.room {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		gap: 0.75rem;
		min-height: 100dvh;
		padding: max(0.5rem, env(safe-area-inset-top)) clamp(0.9rem, 2.2vw, 2rem)
			max(1rem, env(safe-area-inset-bottom));
	}

	/* A game screen never scrolls as a whole. Long lists scroll inside it. */
	.in-game {
		height: 100dvh;
		overflow: hidden;
	}

	.waiting {
		display: grid;
		grid-row: 1 / -1;
		place-content: center;
		justify-items: center;
		gap: 0.75rem;
		text-align: center;
	}
</style>
