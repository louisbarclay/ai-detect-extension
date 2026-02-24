import browser from "webextension-polyfill";

// The polyfill's types don't include `scripting` (MV3-only), but at runtime
// `browser.scripting` passes through to `chrome.scripting` just fine.
const scripting = (browser as any).scripting as typeof chrome.scripting;

browser.runtime.onInstalled.addListener((details) => {
	if (details.reason === "install") {
		browser.tabs.create({
			url: browser.runtime.getURL("start/index.html"),
		});
	}
	// Sync content scripts with current permissions on install/update
	syncContentScripts();
	checkAndSetBadge();
});

browser.runtime.onStartup.addListener(() => checkAndSetBadge());

browser.action.onClicked.addListener(() => {
	browser.tabs.create({
		url: browser.runtime.getURL("hub/index.html"),
	});
});

// Re-sync content scripts whenever permissions change
browser.permissions.onAdded.addListener(() => syncContentScripts());
browser.permissions.onRemoved.addListener(() => syncContentScripts());

const CONTENT_SCRIPTS: {
	id: string;
	origin: string;
	matches: string[];
	js: string;
}[] = [
	{
		id: "tiktok",
		origin: "https://www.tiktok.com/*",
		matches: ["https://www.tiktok.com/ppp*"],
		js: "src/content/tiktok.js",
	},
	{
		id: "google-takeout",
		origin: "https://takeout.google.com/*",
		matches: ["https://takeout.google.com/*"],
		js: "src/content/google-takeout.js",
	},
];

// ─── Badge management ────────────────────────────────────────────────────────

async function checkAndSetBadge() {
	const result = await browser.storage.local.get([
		"tiktok_request_timestamp",
		"youtube_request_timestamp",
	]);
	if (result.tiktok_request_timestamp || result.youtube_request_timestamp) {
		await browser.action.setBadgeText({ text: " " });
		await browser.action.setBadgeBackgroundColor({ color: "#ef4444" });
	} else {
		await browser.action.setBadgeText({ text: "" });
	}
}

browser.runtime.onMessage.addListener((message: { type: string }) => {
	if (message.type === "SET_BADGE") {
		browser.action.setBadgeText({ text: " " });
		browser.action.setBadgeBackgroundColor({ color: "#ef4444" });
	} else if (message.type === "CHECK_BADGE") {
		checkAndSetBadge();
	}
});

// ─── Content script management ───────────────────────────────────────────────

async function syncContentScripts() {
	for (const script of CONTENT_SCRIPTS) {
		const hasPermission = await browser.permissions.contains({
			origins: [script.origin],
		});

		if (hasPermission) {
			try {
				await scripting.registerContentScripts([
					{
						id: script.id,
						matches: script.matches,
						js: [script.js],
						runAt: "document_idle",
					},
				]);
			} catch (e) {
				if (
					e instanceof Error &&
					e.message.includes("already registered")
				) {
					// Script already exists, that's fine
				} else {
					console.error(
						`Failed to register content script "${script.id}":`,
						e,
					);
				}
			}
		} else {
			try {
				await scripting.unregisterContentScripts({
					ids: [script.id],
				});
			} catch {
				// Not registered, that's fine
			}
		}
	}
}
