import browser from "webextension-polyfill";

// Stage types — extend this as we add more stages
export type PlatformStage = "permission-granted";

type Platform = "tiktok" | "youtube";

export interface PanelControl {
	label: string;
	action: () => void;
}

export interface PanelControlGroup {
	title: string;
	controls: PanelControl[];
}

interface ModalContent {
	title: string;
	body: string;
}

function getModalContent(
	stage: PlatformStage,
	platform: Platform,
): ModalContent | null {
	const name = platform === "tiktok" ? "TikTok" : "YouTube";

	switch (stage) {
		case "permission-granted":
			return {
				title: "Your Data",
				body: `Let\u2019s get your ${name} data:`,
			};
		default:
			return null;
	}
}

function createControlButton(control: PanelControl): HTMLButtonElement {
	const btn = document.createElement("button");
	btn.textContent = control.label;
	Object.assign(btn.style, {
		background: "white",
		border: "1px solid #cbd5e1",
		borderRadius: "6px",
		padding: "4px 8px",
		fontSize: "11px",
		color: "#334155",
		cursor: "pointer",
		lineHeight: "1.3",
		whiteSpace: "nowrap",
	});
	btn.addEventListener("mouseenter", () => {
		btn.style.background = "#f1f5f9";
	});
	btn.addEventListener("mouseleave", () => {
		btn.style.background = "white";
	});
	btn.addEventListener("click", () => {
		control.action();
		btn.style.background = "#e2e8f0";
		setTimeout(() => {
			btn.style.background = "white";
		}, 200);
	});
	return btn;
}

// ─── Stage tracker ──────────────────────────────────────────────────────────

const PANEL_STAGES = ["Choose your data", "Make a request"];

function renderStageTracker(container: HTMLElement, currentStage: number) {
	const tracker = document.createElement("div");
	Object.assign(tracker.style, {
		display: "flex",
		alignItems: "center",
		padding: "12px 16px",
		gap: "0",
		borderBottom: "1px solid #f1f5f9",
	});

	PANEL_STAGES.forEach((label, i) => {
		if (i > 0) {
			const line = document.createElement("div");
			Object.assign(line.style, {
				flex: "1",
				height: "1px",
				background: i <= currentStage ? "#cbd5e1" : "#e2e8f0",
				margin: "0 6px",
			});
			tracker.appendChild(line);
		}

		const step = document.createElement("div");
		Object.assign(step.style, {
			display: "flex",
			alignItems: "center",
			gap: "5px",
			cursor: i < currentStage ? "pointer" : "default",
		});

		const isActive = i === currentStage;
		const isPast = i < currentStage;

		const circle = document.createElement("div");
		Object.assign(circle.style, {
			width: "18px",
			height: "18px",
			borderRadius: "50%",
			display: "flex",
			alignItems: "center",
			justifyContent: "center",
			fontSize: "10px",
			fontWeight: "600",
			flexShrink: "0",
			background: isActive ? "#0f172a" : isPast ? "#cbd5e1" : "#e2e8f0",
			color: isActive || isPast ? "white" : "#94a3b8",
		});
		circle.textContent = String(i + 1);

		const text = document.createElement("span");
		Object.assign(text.style, {
			fontSize: "11px",
			color: isActive ? "#1e293b" : "#94a3b8",
			fontWeight: isActive ? "600" : "400",
			whiteSpace: "nowrap",
		});
		text.textContent = label;

		step.appendChild(circle);
		step.appendChild(text);
		tracker.appendChild(step);
	});

	container.appendChild(tracker);
}

// ─── CTA button ─────────────────────────────────────────────────────────────

function randomDelay(): number {
	return 500 + Math.random() * 100;
}

async function runActionSequence(
	actions: (() => void)[],
	btn: HTMLButtonElement,
	onComplete?: () => void,
) {
	btn.disabled = true;
	btn.style.opacity = "0.7";
	btn.style.cursor = "default";
	btn.textContent = "Applying settings\u2026";

	for (let i = 0; i < actions.length; i++) {
		actions[i]();
		if (i < actions.length - 1) {
			await new Promise((r) => setTimeout(r, randomDelay()));
		}
	}

	btn.textContent = "Done!";
	await new Promise((r) => setTimeout(r, 1000));

	if (onComplete) {
		onComplete();
	}
}

function renderCTA(
	container: HTMLElement,
	platformName: string,
	currentStage: number,
	actions?: (() => void)[],
	onSequenceComplete?: () => void,
	stage1CtaLabel?: string,
	stage1CtaAction?: () => void,
	successSelector?: string,
	platformKey?: Platform,
	modalHandle?: ModalHandle,
) {
	const section = document.createElement("div");
	Object.assign(section.style, { padding: "0 16px 12px" });

	const btn = document.createElement("button");

	if (currentStage === 0) {
		btn.textContent = `Next: select your ${platformName} data`;
	} else {
		btn.textContent = stage1CtaLabel ?? "Next: make a request";
	}

	Object.assign(btn.style, {
		width: "100%",
		padding: "10px 16px",
		background: "#0f172a",
		color: "white",
		border: "none",
		borderRadius: "8px",
		fontSize: "14px",
		fontWeight: "600",
		cursor: "pointer",
		lineHeight: "1.4",
	});
	btn.addEventListener("mouseenter", () => {
		if (!btn.disabled)
			btn.style.background = "#1e293b";
	});
	btn.addEventListener("mouseleave", () => {
		if (!btn.disabled)
			btn.style.background = "#0f172a";
	});

	if (currentStage === 0 && actions && actions.length > 0) {
		btn.addEventListener("click", () => {
			if (!btn.disabled) runActionSequence(actions, btn, onSequenceComplete);
		});
	} else if (currentStage === 1 && stage1CtaAction) {
		btn.addEventListener("click", async () => {
			stage1CtaAction();

			if (successSelector && platformKey && modalHandle) {
				btn.disabled = true;
				btn.style.opacity = "0.7";
				btn.style.cursor = "default";
				btn.textContent = "Requesting\u2026";

				const found = await pollForSelector(successSelector);
				if (found) {
					await browser.storage.local.set({
						[`${platformKey}_request_timestamp`]: Date.now(),
					});
					browser.runtime.sendMessage({ type: "SET_BADGE" });
					modalHandle.showSuccess(platformKey);
				} else {
					btn.disabled = false;
					btn.style.opacity = "1";
					btn.style.cursor = "pointer";
					btn.textContent = stage1CtaLabel ?? "Next: make a request";
				}
			}
		});
	}

	section.appendChild(btn);

	if (currentStage === 0) {
		const subtext = document.createElement("p");
		subtext.textContent =
			"We\u2019ll apply recommended settings of which data to download";
		Object.assign(subtext.style, {
			margin: "8px 0 0",
			fontSize: "12px",
			color: "#94a3b8",
			textAlign: "center",
			lineHeight: "1.4",
		});
		section.appendChild(subtext);
	}

	container.appendChild(section);
}

// ─── Collapsible controls ───────────────────────────────────────────────────

function renderCollapsibleControls(
	container: HTMLElement,
	groups: PanelControlGroup[],
) {
	if (groups.length === 0) return;

	const wrapper = document.createElement("div");
	Object.assign(wrapper.style, { padding: "0 16px 16px" });

	const details = document.createElement("details");

	const summary = document.createElement("summary");
	summary.textContent = "Advanced controls";
	Object.assign(summary.style, {
		fontSize: "12px",
		color: "#94a3b8",
		cursor: "pointer",
		userSelect: "none",
		padding: "4px 0",
		marginBottom: "8px",
		listStyle: "revert",
	});
	details.appendChild(summary);

	for (const group of groups) {
		const groupEl = document.createElement("div");
		Object.assign(groupEl.style, { marginBottom: "12px" });

		const groupTitle = document.createElement("div");
		Object.assign(groupTitle.style, {
			fontSize: "10px",
			fontWeight: "600",
			color: "#94a3b8",
			textTransform: "uppercase",
			letterSpacing: "0.05em",
			marginBottom: "6px",
		});
		groupTitle.textContent = group.title;
		groupEl.appendChild(groupTitle);

		const buttonsRow = document.createElement("div");
		Object.assign(buttonsRow.style, {
			display: "flex",
			flexWrap: "wrap",
			gap: "4px",
		});

		for (const control of group.controls) {
			buttonsRow.appendChild(createControlButton(control));
		}

		groupEl.appendChild(buttonsRow);
		details.appendChild(groupEl);
	}

	wrapper.appendChild(details);
	container.appendChild(wrapper);
}

// ─── Modal ──────────────────────────────────────────────────────────────────

interface ReadyOptions {
	bodyText: string;
	controlGroups: PanelControlGroup[];
	platformName: string;
	ctaActions?: (() => void)[];
	stage1CtaLabel?: string;
	stage1CtaAction?: () => void;
	currentStage?: number;
	successSelector?: string;
	platformKey?: Platform;
}

interface ModalHandle {
	updateBody: (text: string) => void;
	showReady: (options: ReadyOptions) => void;
	showSuccess: (platformKey: Platform) => void;
	showPostReload: (platformKey: Platform, readyOptions: ReadyOptions) => void;
}

function createModal(content: ModalContent): ModalHandle | null {
	if (document.getElementById("your-data-ext-modal")) return null;

	const modal = document.createElement("div");
	modal.id = "your-data-ext-modal";
	Object.assign(modal.style, {
		position: "fixed",
		bottom: "20px",
		right: "20px",
		zIndex: "2147483647",
		width: "340px",
		maxHeight: "80vh",
		background: "white",
		borderRadius: "12px",
		boxShadow: "0 4px 24px rgba(0, 0, 0, 0.12)",
		fontFamily:
			'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
		overflow: "hidden",
		lineHeight: "1.4",
		display: "flex",
		flexDirection: "column",
	});

	// Header
	const header = document.createElement("div");
	Object.assign(header.style, {
		background: "#f8fafc",
		borderBottom: "1px solid #e2e8f0",
		color: "#0f172a",
		padding: "12px 16px",
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		fontSize: "14px",
		fontWeight: "600",
		flexShrink: "0",
	});

	const titleSpan = document.createElement("span");
	titleSpan.textContent = content.title;

	const closeBtn = document.createElement("button");
	closeBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
	Object.assign(closeBtn.style, {
		background: "#e2e8f0",
		border: "none",
		color: "#64748b",
		width: "22px",
		height: "22px",
		borderRadius: "50%",
		cursor: "pointer",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		lineHeight: "1",
		padding: "0",
	});
	closeBtn.addEventListener("click", () => modal.remove());

	// Left side: logo + title
	const leftSide = document.createElement("div");
	Object.assign(leftSide.style, {
		display: "flex",
		alignItems: "center",
		gap: "8px",
	});

	const logoSvg = document.createElement("div");
	logoSvg.innerHTML = '<svg width="20" height="20" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M67.4583 82.625V56.0833C67.4583 55.0777 67.0589 54.1133 66.3478 53.4022C65.6367 52.6912 64.6723 52.2917 63.6667 52.2917H33.3333C32.3277 52.2917 31.3633 52.6912 30.6522 53.4022C29.9411 54.1133 29.5417 55.0777 29.5417 56.0833V82.625" stroke="#61A7FF" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M29.5417 14.375V29.5417C29.5417 30.5473 29.9411 31.5117 30.6522 32.2228C31.3633 32.9339 32.3277 33.3333 33.3333 33.3333H59.875" stroke="#61A7FF" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M60.6333 14.375C62.6336 14.4035 64.5416 15.2212 65.9417 16.65L80.35 31.0583C81.7788 32.4584 82.5965 34.3664 82.625 36.3667V75.0417C82.625 77.0529 81.826 78.9817 80.4039 80.4039C78.9817 81.826 77.0529 82.625 75.0417 82.625H21.9583C19.9471 82.625 18.0183 81.826 16.5961 80.4039C15.174 78.9817 14.375 77.0529 14.375 75.0417V21.9583C14.375 19.9471 15.174 18.0183 16.5961 16.5961C18.0183 15.174 19.9471 14.375 21.9583 14.375H60.6333Z" stroke="#FF61A7" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
	Object.assign(logoSvg.style, {
		display: "flex",
		alignItems: "center",
		flexShrink: "0",
	});

	leftSide.appendChild(logoSvg);
	leftSide.appendChild(titleSpan);

	header.appendChild(leftSide);
	header.appendChild(closeBtn);

	// Scrollable body
	const bodyContainer = document.createElement("div");
	Object.assign(bodyContainer.style, {
		overflowY: "auto",
		flex: "1",
	});

	// Initial message
	const bodyEl = document.createElement("div");
	Object.assign(bodyEl.style, {
		padding: "16px",
		fontSize: "14px",
		color: "#334155",
	});
	bodyEl.textContent = content.body;
	bodyContainer.appendChild(bodyEl);

	modal.appendChild(header);
	modal.appendChild(bodyContainer);
	document.body.appendChild(modal);

	const handle: ModalHandle = {
		updateBody(text: string) {
			bodyContainer.innerHTML = "";
			const el = document.createElement("div");
			Object.assign(el.style, {
				padding: "16px",
				fontSize: "14px",
				color: "#334155",
			});
			el.textContent = text;
			bodyContainer.appendChild(el);
		},

		showReady(options: ReadyOptions) {
			bodyContainer.innerHTML = "";
			const stage = options.currentStage ?? 0;

			// Stage tracker
			renderStageTracker(bodyContainer, stage);

			// Body text
			const body = document.createElement("div");
			Object.assign(body.style, {
				padding: "16px",
				fontSize: "14px",
				color: "#334155",
			});
			body.textContent = options.bodyText;
			bodyContainer.appendChild(body);

			// CTA button
			renderCTA(
				bodyContainer,
				options.platformName,
				stage,
				options.ctaActions,
				() => handle.showReady({ ...options, currentStage: 1 }),
				options.stage1CtaLabel,
				options.stage1CtaAction,
				options.successSelector,
				options.platformKey,
				handle,
			);

			// Collapsible controls
			renderCollapsibleControls(bodyContainer, options.controlGroups);
		},

		showSuccess(platformKey: Platform) {
			bodyContainer.innerHTML = "";
			const wrapper = document.createElement("div");
			Object.assign(wrapper.style, {
				padding: "24px 16px",
				textAlign: "center",
			});

			// Green checkmark circle
			const circle = document.createElement("div");
			Object.assign(circle.style, {
				width: "48px",
				height: "48px",
				borderRadius: "50%",
				background: "#22c55e",
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				margin: "0 auto 16px",
				fontSize: "24px",
				color: "white",
			});
			circle.textContent = "\u2713";
			wrapper.appendChild(circle);

			const msg = document.createElement("p");
			Object.assign(msg.style, {
				fontSize: "14px",
				color: "#334155",
				lineHeight: "1.5",
			});
			msg.textContent =
				"Great! Your data has been requested. Make sure to pin the Your Data icon in your taskbar \u2014 this will show a red dot reminding you to come back and download later. Once you\u2019ve downloaded your data, you can delete the extension.";
			wrapper.appendChild(msg);

			bodyContainer.appendChild(wrapper);
		},

		showPostReload(platformKey: Platform, readyOptions: ReadyOptions) {
			bodyContainer.innerHTML = "";
			const wrapper = document.createElement("div");
			Object.assign(wrapper.style, {
				padding: "24px 16px",
				textAlign: "center",
			});

			const msg = document.createElement("p");
			Object.assign(msg.style, {
				fontSize: "14px",
				color: "#334155",
				lineHeight: "1.5",
				marginBottom: "12px",
			});
			msg.textContent = "You\u2019ve successfully requested your data.";
			wrapper.appendChild(msg);

			const link = document.createElement("a");
			Object.assign(link.style, {
				color: "#334155",
				textDecoration: "underline",
				cursor: "pointer",
				fontSize: "14px",
			});
			link.textContent = "Request again";
			link.addEventListener("click", async (e) => {
				e.preventDefault();
				await browser.storage.local.remove(
					`${platformKey}_request_timestamp`,
				);
				browser.runtime.sendMessage({ type: "CHECK_BADGE" });
				handle.showReady({ ...readyOptions, currentStage: 0 });
			});
			wrapper.appendChild(link);

			bodyContainer.appendChild(wrapper);
		},
	};

	return handle;
}

// ─── Public API ─────────────────────────────────────────────────────────────

export interface PanelOptions {
	controlGroups?: PanelControlGroup[];
	/** CSS selectors to probe — if none match, show a login prompt instead of controls */
	probeSelectors?: string[];
	/** Display name for the platform (e.g. "TikTok", "YouTube") */
	platformName: string;
	/** Sequence of actions the CTA button will execute with delays between them */
	ctaActions?: (() => void)[];
	/** Label for the stage 2 CTA button */
	stage1CtaLabel?: string;
	/** Action for the stage 2 CTA button */
	stage1CtaAction?: () => void;
	/** CSS selector to poll for after stage 1 CTA to detect success */
	successSelector?: string;
}

const PROBE_INTERVAL_MS = 1000;
const PROBE_TIMEOUT_MS = 15000;

export async function initPanel(platform: Platform, options: PanelOptions) {
	const storageKey = `${platform}_stage`;
	const timestampKey = `${platform}_request_timestamp`;
	const result = await browser.storage.local.get([storageKey, timestampKey]);
	const stage = result[storageKey] as PlatformStage | undefined;
	const timestamp = result[timestampKey] as number | undefined;

	if (!stage) return;

	const content = getModalContent(stage, platform);
	if (!content) return;

	const readyOptions: ReadyOptions = {
		bodyText: content.body,
		controlGroups: options.controlGroups ?? [],
		platformName: options.platformName,
		ctaActions: options.ctaActions,
		stage1CtaLabel: options.stage1CtaLabel,
		stage1CtaAction: options.stage1CtaAction,
		successSelector: options.successSelector,
		platformKey: platform,
	};

	if (options.probeSelectors && options.probeSelectors.length > 0) {
		// Show modal immediately with a checking message
		const handle = createModal({
			title: content.title,
			body: "Checking you\u2019re logged in\u2026",
		});
		if (!handle) return;

		waitForProbeSelectors(
			options.probeSelectors,
			() => {
				if (timestamp) {
					handle.showPostReload(platform, readyOptions);
				} else {
					handle.showReady(readyOptions);
				}
			},
			() =>
				handle.updateBody("Are you logged in? Please log in and try again."),
		);
	} else {
		const handle = createModal(content);
		if (!handle) return;
		if (timestamp) {
			handle.showPostReload(platform, readyOptions);
		} else {
			handle.showReady(readyOptions);
		}
	}
}

/**
 * Poll for a single CSS selector. Returns true if found within timeout, false otherwise.
 */
function pollForSelector(selector: string): Promise<boolean> {
	if (document.querySelector(selector) !== null) return Promise.resolve(true);

	return new Promise((resolve) => {
		const start = Date.now();
		const interval = setInterval(() => {
			if (document.querySelector(selector) !== null) {
				clearInterval(interval);
				resolve(true);
			} else if (Date.now() - start >= PROBE_TIMEOUT_MS) {
				clearInterval(interval);
				resolve(false);
			}
		}, PROBE_INTERVAL_MS);
	});
}

/**
 * Poll for probe selectors. Calls `onFound` as soon as any selector matches,
 * or `onTimeout` after PROBE_TIMEOUT_MS if none ever match.
 */
function waitForProbeSelectors(
	selectors: string[],
	onFound: () => void,
	onTimeout: () => void,
) {
	// Check immediately first
	if (selectors.some((sel) => document.querySelector(sel) !== null)) {
		onFound();
		return;
	}

	const start = Date.now();
	const interval = setInterval(() => {
		if (selectors.some((sel) => document.querySelector(sel) !== null)) {
			clearInterval(interval);
			onFound();
		} else if (Date.now() - start >= PROBE_TIMEOUT_MS) {
			clearInterval(interval);
			onTimeout();
		}
	}, PROBE_INTERVAL_MS);
}
