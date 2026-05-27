<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { wsClient as peerService } from '$lib/services/ws-client.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import ParticipantsList from '$lib/components/ParticipantsList.svelte';
	import RoomCodeDisplay from '$lib/components/RoomCodeDisplay.svelte';
	import GameHeader from '$lib/components/GameHeader.svelte';
	import AdminProjectPanel from '$lib/components/AdminProjectPanel.svelte';
	import AdminNightActionsPanel from '$lib/components/AdminNightActionsPanel.svelte';
	import AdminRoleDistributionPanel from '$lib/components/AdminRoleDistributionPanel.svelte';
	import PlayerGameView from '$lib/components/PlayerGameView.svelte';
	import GameLobby from '$lib/components/GameLobby.svelte';
	import RoleRevealDialog from '$lib/components/RoleRevealDialog.svelte';
	import SendMessageDialog from '$lib/components/SendMessageDialog.svelte';
	import IncomingMessageDialog from '$lib/components/IncomingMessageDialog.svelte';
	import PresidentRevealDialog from '$lib/components/PresidentRevealDialog.svelte';
	import ProjectSelectionDialog from '$lib/components/ProjectSelectionDialog.svelte';
	import CommitteeSelectionDialog from '$lib/components/CommitteeSelectionDialog.svelte';
	import CommitteeVoteDialog from '$lib/components/CommitteeVoteDialog.svelte';
	import ProjectResultDialog from '$lib/components/ProjectResultDialog.svelte';
	import AdminTrackerPanel from '$lib/components/AdminTrackerPanel.svelte';
	import JailConfirmDialog from '$lib/components/JailConfirmDialog.svelte';
	import CoaInboxDialog from '$lib/components/CoaInboxDialog.svelte';
	import AdminUndoButton from '$lib/components/AdminUndoButton.svelte';
	import AdminAuditLogPanel from '$lib/components/AdminAuditLogPanel.svelte';
	import { snapshotStore } from '$lib/stores/game-snapshots.svelte';
	import WinDialog from '$lib/components/WinDialog.svelte';
	import { Toaster } from '$lib/components/ui/sonner';
	import { toast } from 'svelte-sonner';
	import ChangeRoleDialog from '$lib/components/ChangeRoleDialog.svelte';
	import AdminTransferDialog from '$lib/components/AdminTransferDialog.svelte';
	import JailedScreen from '$lib/components/JailedScreen.svelte';
	import SilencedScreen from '$lib/components/SilencedScreen.svelte';
	import SpectatorView from '$lib/components/SpectatorView.svelte';
	import PhaseBanner from '$lib/components/PhaseBanner.svelte';
	import { spectatorStore } from '$lib/stores/spectator.svelte';
	import type { CinematicOverlay, ProjectCard, CommitteeVote, VoteChoice, ProjectPhase, PlayerGameState, WinResult, CoaReport, RoleType, Role } from '$lib/types/game';
	import type { SpectatorEvent } from '$lib/services/peer-types';
	import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
	import Loader2 from '@lucide/svelte/icons/loader-2';

	const code = $derived(page.params.code);
	let isInitializing = $state(true);
	let showRoleDialog = $state(false);
	let showSendMessageDialog = $state(false);
	let sendMessageTargetId = $state('');
	let sendMessageTargetName = $state('');
	let showIncomingMessage = $state(false);
	let showPresidentDialog = $state(false);

	// Project system state
	let showProjectSelection = $state(false);
	let showCommitteeSelection = $state(false);
	let showCommitteeVote = $state(false);
	let showProjectResult = $state(false);

	// New feature state
	let showJailConfirm = $state(false);
	let jailTargetId = $state('');
	let jailTargetName = $state('');
	let showCoaInbox = $state(false);
	let showWin = $state(false);
	let showChangeRole = $state(false);
	let showTransferDialog = $state(false);
	let transferTargetId = $state('');
	let transferTargetName = $state('');
	let isTransferring = $state(false);

	// Some dialogs are driven open by persistent game state (a resolved project, a
	// win). A naive "force open from state" effect re-opens them on every reactive
	// tick, so closing them (X / Continue / Esc / overlay) just re-opens instantly
	// and feels like a dead button. We auto-open each one ONCE per distinct state
	// (tracked by key below); after that the user can close it for good. A new
	// result — or a fresh page mount / reconnect — opens it again.
	let shownResultKey = $state<string | null>(null);
	let winShown = $state(false);
	let projectSelectionAutoOpened = $state(false);

	// Local banner overlay for players receiving phase-banner/intro events
	let playerBannerOverlay = $state<CinematicOverlay | null>(null);
	let bannerClearTimer: ReturnType<typeof setTimeout> | null = null;

	function showPlayerBanner(overlay: CinematicOverlay, durationMs = 5000): void {
		if (bannerClearTimer) clearTimeout(bannerClearTimer);
		playerBannerOverlay = overlay;
		bannerClearTimer = setTimeout(() => { playerBannerOverlay = null; }, durationMs);
	}

	const isSpectator = $derived(roomStore.localParticipant?.isSpectator === true);

	const isLocalPresident = $derived(
		gameStore.presidentId != null &&
		gameStore.presidentId === roomStore.localParticipant?.id
	);

	const localId = $derived(roomStore.localParticipant?.id ?? '');
	const localRole = $derived(gameStore.localRole);
	const isCoa = $derived(localRole?.type === 'coa');

	// Identity of the currently-resolved project result, so a dismissed result
	// stays dismissed but a new one re-opens the dialog. Null when not resolved.
	const resultKey = $derived(
		gameStore.project.phase === 'resolved' && gameStore.project.result
			? `${gameStore.trackers.year}:${gameStore.project.selectedProject?.id ?? ''}:${gameStore.project.result}`
			: null
	);
	// Whether the local player has already cast their committee vote this round.
	const hasVotedLocally = $derived(
		gameStore.project.votes.some((v) => v.participantId === localId)
	);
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
			},
			onRoleChanged: (raw: unknown) => {
				const p = raw as { role: Role };
				gameStore.receiveRoleChanged(p.role);
				toast.info(`Your role has been changed to: ${p.role.name}`);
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
				const p = raw as { gameState: import('$lib/types/game').ExportedGameState; lastEvent?: SpectatorEvent };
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
				if (isSpectator) return;
				showPlayerBanner({ type: 'phase-banner', phase: payload.phase, year: payload.year });
			},
			onIntroSlide: (_payload: unknown) => { /* players don't see team reveal */ },
			onIntroCountdown: (_payload: unknown) => { /* players don't see intro countdown */ }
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
			} catch { /* best effort during unload */ }
		};
		const onPageHide = (event: PageTransitionEvent) => {
			if (event.persisted) return;
			try {
				peerService.destroy();
			} catch { /* best effort during unload */ }
		};
		window.addEventListener('beforeunload', onBeforeUnload);
		window.addEventListener('pagehide', onPageHide);
		return () => {
			window.removeEventListener('beforeunload', onBeforeUnload);
			window.removeEventListener('pagehide', onPageHide);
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
		// Auto-open once per distinct result; after that, respect the user closing it.
		if (resultKey && resultKey !== shownResultKey) {
			showProjectResult = true;
			shownResultKey = resultKey;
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

	$effect(() => {
		if (gameStore.showCoaInbox && isCoa) {
			showCoaInbox = true;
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
		if (phase === 'voting' && !roomStore.isAdmin && gameStore.project.selectedProject) {
			// Don't re-open the vote dialog once this player has already voted —
			// the phase stays 'voting' until everyone votes, which would otherwise
			// trap the voter behind a dialog they can't dismiss.
			if (gameStore.project.committeeIds.includes(localId) && !hasVotedLocally) {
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

	function handleStartGame(
		roleAssignments?: Array<{ participantId: string; roleType: RoleType }>
	) {
		const success = gameStore.startGame(roleAssignments);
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
		gameStore.setPresident(participantId);
		const name = roomStore.participants.find((p) => p.id === participantId)?.name;
		toast.success(`${name ?? 'Player'} is now the President`);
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
		snapshotStore.takeSnapshot(gameStore.exportGameState(), `Jail: ${jailTargetName}`);
		const success = gameStore.jailPlayer(jailTargetId);
		if (success) {
			const ps = gameStore.playerStates[jailTargetId];
			if (ps?.status === 'eliminated') {
				gameStore.logAction(`${jailTargetName} permanently eliminated`, 'jail');
				toast.error(`${jailTargetName} has been permanently eliminated!`);
			} else {
				gameStore.logAction(`${jailTargetName} jailed (Strike ${ps?.strikes ?? 1})`, 'jail');
				toast.warning(`${jailTargetName} has been jailed (Strike ${ps?.strikes ?? 1})`);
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

	// --- Admin ability execution ---
	function handleAdminAutoJail(targetId: string) {
		const name = gameStore.playerRoles.find((r) => r.participantId === targetId)?.participantName ?? 'Player';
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
		const name = gameStore.playerRoles.find((r) => r.participantId === targetId)?.participantName ?? 'Player';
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

	function handleNakaw(confirmed: boolean) {
		if (confirmed) {
			snapshotStore.takeSnapshot(gameStore.exportGameState(), 'Nakaw');
			gameStore.executeNakaw(true);
			gameStore.logAction(`Nakaw: ${gameStore.state.stealThisYear} stolen from Kaban`, 'steal');
			toast.success(`Nakaw executed — ${gameStore.state.stealThisYear} stolen from Kaban.`);
		} else {
			gameStore.executeNakaw(false);
			toast.info('Nakaw skipped for this year.');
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

	// --- Phase transitions ---
	function handleEnterDayPhase() {
		gameStore.enterDayPhase();
		toast.info('Day Phase beginning…');
	}

	function handleEnterNightPhase() {
		gameStore.enterNightPhase();
		toast.info('Night Phase beginning…');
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
			const name = gameStore.playerRoles.find((r) => r.participantId === participantId)?.participantName ?? 'Player';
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
</script>

<Toaster position="top-center" />

<!-- Phase/intro cinematic overlay for admin -->
{#if !isSpectator && gameStore.cinematicOverlay}
	<PhaseBanner overlay={gameStore.cinematicOverlay} />
{/if}

<!-- Phase/intro cinematic overlay for players (received via peer message) -->
{#if !isSpectator && !roomStore.isAdmin && playerBannerOverlay}
	<PhaseBanner overlay={playerBannerOverlay} />
{/if}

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

{#if isSpectator}
	<SpectatorView />
{:else}

{#if isJailed && myPlayerState && localRole}
	<JailedScreen
		playerState={myPlayerState}
		year={gameStore.trackers.year}
	/>
{/if}

{#if !isJailed && localRole?.type === 'coa' && gameStore.coaSilencedThisYear}
	<SilencedScreen />
{/if}

{#if isInitializing || roomStore.isReconnecting || isTransferring}
	<div class="bg-background flex min-h-screen flex-col items-center justify-center gap-4 p-4">
		<Loader2 class="text-brand-gold-dark h-8 w-8 animate-spin" />
		<div class="text-center">
			<h2 class="brand-display text-xl">
				{#if isTransferring}
					Transferring admin role…
				{:else if roomStore.isReconnecting}
					Reconnecting to room…
				{:else}
					Joining room…
				{/if}
			</h2>
			<p class="brand-label text-muted-foreground mt-2 text-xs">Room · {code}</p>
			{#if roomStore.isReconnecting && !roomStore.isAdmin}
				<p class="text-muted-foreground/80 mt-2 text-xs italic">Host may be restarting. Retrying automatically…</p>
			{/if}
		</div>
	</div>
{:else}
	<div class="min-h-screen bg-background">
		<GameHeader
			{code}
			{isCoa}
			onLeaveRoom={handleLeaveRoom}
			onViewRole={handleViewRole}
			onOpenCoaInbox={() => { showCoaInbox = true; }}
		/>

		<main class="container mx-auto px-4 py-4 sm:py-6">
			<div class="grid gap-6 lg:grid-cols-3">
				<div class="lg:col-span-2">
					{#if gameStore.phase === 'lobby'}
						<Card.Root class="h-full shadow-card">
							<Card.Header>
								<Card.Title class="brand-display flex items-center gap-2 text-2xl">
									<Gamepad2 class="text-brand-gold-dark h-5 w-5" />
									Game Session
								</Card.Title>
								<Card.Description class="italic">
									{#if roomStore.isAdmin}
										You are the moderator of this session. You will not receive a role.
									{:else}
										You have joined the session. Waiting for the moderator to start the game.
									{/if}
								</Card.Description>
							</Card.Header>
							<Card.Content>
								<div class="border-border/40 bg-muted/40 flex min-h-[300px] flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center">
									<Gamepad2 class="text-muted-foreground/50 mb-4 h-12 w-12" />
									<h3 class="brand-display text-muted-foreground mb-2 text-xl">
										Waiting for Players
									</h3>
									<p class="text-muted-foreground/75 max-w-sm text-sm italic">
										The game will begin once the moderator starts it. Make sure all players have joined before starting.
									</p>
									</div>
							</Card.Content>
						</Card.Root>
					{:else}
						<Card.Root class="h-full shadow-card overflow-hidden">
							<Card.Header class="min-w-0">
								<Card.Title class="brand-display flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xl sm:text-2xl">
									<Gamepad2 class="text-brand-gold-dark h-5 w-5 shrink-0" />
									<span class="min-w-0 break-words">Game in Progress</span>
									<span class="brand-badge shrink-0">Year {gameStore.trackers.year}</span>
								</Card.Title>
								<Card.Description class="break-words">
									{#if roomStore.isAdmin}
										{#if gameStore.phase === 'role-reveal'}
											Players are viewing their assigned roles. You are the moderator.
										{:else if gameStore.phase === 'day'}
											Day Phase — session in progress.
										{:else if gameStore.phase === 'night'}
											Night Phase — awaiting actions.
										{:else if gameStore.phase === 'voting'}
											Voting in progress.
										{:else if gameStore.phase === 'ended'}
											Game has ended.
										{/if}
									{:else}
										Round {gameStore.round} · {gameStore.phase}
									{/if}
								</Card.Description>
							</Card.Header>
							<Card.Content>
								{#if roomStore.isAdmin}
									<div class="space-y-4">
										<AdminTrackerPanel
											trackers={gameStore.trackers}
											playerStates={gameStore.playerStates}
											playerRoles={gameStore.playerRoles}
											onAnnounceKaban={handleAnnounceKaban}
											onAdvanceYear={handleAdvanceYear}
											onSendAudit={handleSendAuditToCoa}
											onEnterDayPhase={handleEnterDayPhase}
											onEnterNightPhase={handleEnterNightPhase}
										/>

										<AdminProjectPanel
											onInitiateProject={handleInitiateProject}
											onSelectForPresident={(id) => gameStore.selectProject(id)}
											onOpenCommitteeSelection={() => { showCommitteeSelection = true; }}
											onInitiateVoting={handleInitiateVoting}
											onResendProjectSelection={handleResendProjectSelection}
											onUndoProjectSelection={handleUndoProjectSelection}
											onCastVote={(id, vote) => gameStore.adminCastVote(id, vote)}
										/>

										<AdminNightActionsPanel
											onAutoJail={handleAdminAutoJail}
											onTokhang={handleAdminTokhang}
											onSuhol={handleAdminSuhol}
											onNakaw={handleNakaw}
										/>

										<AdminUndoButton onUndo={handleUndo} />

										<AdminAuditLogPanel audits={gameStore.audits} gameLog={gameStore.gameLog} />

										<AdminRoleDistributionPanel
											{isTransferring}
											onMakePresident={handleMakePresident}
											onEndPresidency={handleEndPresidency}
											onSendMessage={handleOpenSendMessage}
											onJail={handleOpenJail}
											onOpenChangeRole={() => { showChangeRole = true; }}
											onTransferAdmin={handleTransferAdmin}
											onKick={handleKickFromMain}
										/>
									</div>
								{:else}
									<PlayerGameView
										onResumeProjectSelection={() => {
											showProjectSelection = true;
										}}
										onOpenCoaInbox={() => {
											showCoaInbox = true;
										}}
									/>
								{/if}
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

{/if}
