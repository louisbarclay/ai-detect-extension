<script lang="ts">
	import browser from "webextension-polyfill";
	import { ExternalLink } from "lucide-svelte";
	import StageTracker from "./StageTracker.svelte";

	const ANONYMIZER_URL = "https://data-history.pages.dev/";

	type PlatformState =
		| "needs-permission"
		| "permission-granted"
		| "data-requested"
		| "anonymize";

	const HUB_STAGES = [
		"Grant permission",
		"Request data",
		"Download data",
		"Anonymize data",
	];
	const ALL_STATES: PlatformState[] = [
		"needs-permission",
		"permission-granted",
		"data-requested",
		"anonymize",
	];

	function stageIndex(state: PlatformState): number {
		switch (state) {
			case "needs-permission":
				return 0;
			case "permission-granted":
				return 1;
			case "data-requested":
				return 2;
			case "anonymize":
				return 3;
		}
	}

	const TIKTOK_ORIGIN = "https://www.tiktok.com/*";
	const GOOGLE_TAKEOUT_ORIGIN = "https://takeout.google.com/*";
	const TIKTOK_DATA_URL = "https://www.tiktok.com/ppp";
	const GOOGLE_TAKEOUT_URL = "https://takeout.google.com/";

	let tiktokState: PlatformState = "needs-permission";
	let youtubeState: PlatformState = "needs-permission";

	let tiktokTimestamp: number | null = null;
	let youtubeTimestamp: number | null = null;

	let tiktokDownloaded = false;
	let youtubeDownloaded = false;
	let tiktokAnonymized = false;
	let youtubeAnonymized = false;

	async function checkPermissions() {
		const hasTiktok = await browser.permissions.contains({
			origins: [TIKTOK_ORIGIN],
		});
		const hasGoogle = await browser.permissions.contains({
			origins: [GOOGLE_TAKEOUT_ORIGIN],
		});

		const timestamps = await browser.storage.local.get([
			"tiktok_request_timestamp",
			"youtube_request_timestamp",
		]);
		tiktokTimestamp = (timestamps.tiktok_request_timestamp as number) ?? null;
		youtubeTimestamp = (timestamps.youtube_request_timestamp as number) ?? null;

		if (hasTiktok && tiktokTimestamp) {
			tiktokState = "data-requested";
		} else {
			tiktokState = hasTiktok ? "permission-granted" : "needs-permission";
		}
		if (hasGoogle && youtubeTimestamp) {
			youtubeState = "data-requested";
		} else {
			youtubeState = hasGoogle ? "permission-granted" : "needs-permission";
		}
	}

	checkPermissions();

	async function grantTiktok() {
		const granted = await browser.permissions.request({
			origins: [TIKTOK_ORIGIN],
		});
		if (granted) {
			tiktokState = "permission-granted";
			await browser.storage.local.set({
				tiktok_stage: "permission-granted",
			});
			await browser.tabs.create({ url: TIKTOK_DATA_URL });
		}
	}

	async function grantYoutube() {
		const granted = await browser.permissions.request({
			origins: [GOOGLE_TAKEOUT_ORIGIN],
		});
		if (granted) {
			youtubeState = "permission-granted";
			await browser.storage.local.set({
				youtube_stage: "permission-granted",
			});
			await browser.tabs.create({ url: GOOGLE_TAKEOUT_URL });
		}
	}

	function goToTiktok() {
		browser.tabs.create({ url: TIKTOK_DATA_URL });
	}

	function goToYoutube() {
		browser.tabs.create({ url: GOOGLE_TAKEOUT_URL });
	}

	// Debug functions
	async function revokeTiktok() {
		await browser.permissions.remove({ origins: [TIKTOK_ORIGIN] });
		await browser.storage.local.remove([
			"tiktok_stage",
			"tiktok_request_timestamp",
		]);
		browser.runtime.sendMessage({ type: "CHECK_BADGE" });
		tiktokState = "needs-permission";
		tiktokTimestamp = null;
	}

	async function revokeYoutube() {
		await browser.permissions.remove({
			origins: [GOOGLE_TAKEOUT_ORIGIN],
		});
		await browser.storage.local.remove([
			"youtube_stage",
			"youtube_request_timestamp",
		]);
		browser.runtime.sendMessage({ type: "CHECK_BADGE" });
		youtubeState = "needs-permission";
		youtubeTimestamp = null;
	}

	async function clearTiktokTimestamp() {
		await browser.storage.local.remove("tiktok_request_timestamp");
		browser.runtime.sendMessage({ type: "CHECK_BADGE" });
		await checkPermissions();
	}

	async function clearYoutubeTimestamp() {
		await browser.storage.local.remove("youtube_request_timestamp");
		browser.runtime.sendMessage({ type: "CHECK_BADGE" });
		await checkPermissions();
	}

	function setTiktokState(e: Event) {
		tiktokState = (e.target as HTMLSelectElement).value as PlatformState;
		tiktokDownloaded = false;
		tiktokAnonymized = false;
	}

	function setYoutubeState(e: Event) {
		youtubeState = (e.target as HTMLSelectElement).value as PlatformState;
		youtubeDownloaded = false;
		youtubeAnonymized = false;
	}

	function goToAnonymizeTiktok() {
		tiktokState = "anonymize";
	}

	function goToAnonymizeYoutube() {
		youtubeState = "anonymize";
	}
</script>

<main class="flex justify-center items-center p-6 min-h-screen">
	<div class="space-y-6 w-full max-w-2xl">
		<div>
			<img src="/icon.svg" alt="Your Data" class="mb-3 w-8 h-8" />
			<h1 class="text-2xl font-semibold tracking-tight text-slate-900">
				Your Data Hub
			</h1>
			<p class="mt-2 text-sm text-slate-500">
				Here you can manage your requests for TikTok and YouTube data.
			</p>
		</div>

		<!-- TikTok section -->
		<section class="px-4 py-3 space-y-2.5 bg-white rounded-lg border border-slate-200">
			<div class="flex items-center gap-2">
				<h2 class="text-sm font-medium text-slate-800">Your TikTok data</h2>
				<span class="px-1.5 py-0.5 text-[10px] font-medium text-red-600 bg-red-50 rounded">Only for TikTok account holders</span>
			</div>
			<StageTracker stages={HUB_STAGES} activeIndex={stageIndex(tiktokState)} />

			{#if tiktokState === "needs-permission"}
				<p class="text-xs text-slate-500">
					To help you request your TikTok data, please grant us
					permission to see <span class="font-medium">tiktok.com</span>, so we can
					walk you through the process.
				</p>
				<button
					on:click={grantTiktok}
					class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
				>
					Grant permission to TikTok
				</button>
				<p class="text-xs text-center text-slate-400">
					We'll only be able to see the site, not any of your personal data
				</p>
			{:else if tiktokState === "data-requested"}
				<p class="text-xs text-slate-500">
					You've requested your TikTok data. It may take a couple of days for
					TikTok to provide it to you.
				</p>
				<label class="flex gap-2.5 items-center cursor-pointer">
					<input
						type="checkbox"
						bind:checked={tiktokDownloaded}
						class="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
					/>
					<span class="text-xs text-slate-700"
						>TikTok have provided my data and I've downloaded it</span
					>
				</label>
				{#if tiktokDownloaded}
					<button
						on:click={goToAnonymizeTiktok}
						class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
					>
						Next: Anonymize your data
					</button>
				{:else}
					<button
						on:click={goToTiktok}
						class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
					>
						Check your data request
					</button>
				{/if}
			{:else if tiktokState === "permission-granted"}
				<p class="text-xs text-slate-500">
					<span class="font-medium text-slate-700">Next step:</span> we'll walk you through
					getting your data from TikTok in your TikTok settings.
				</p>
				<button
					on:click={goToTiktok}
					class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
				>
					Go to TikTok's data request page
				</button>
			{:else if tiktokState === "anonymize"}
				<p class="text-xs text-slate-500">
					A completely anonymized version of your data will help us improve
					our tools for exporting your data. You'll be taken to
					our external tool, which only sees your data in the browser. Follow
					the instructions there to anonymize and provide your data.
				</p>
				{#if tiktokAnonymized}
					<p class="text-sm font-medium text-green-600">
						You're all done with your TikTok data export! Feel free to delete
						this extension.
					</p>
				{:else}
					<label class="flex gap-2.5 items-center cursor-pointer">
						<input
							type="checkbox"
							bind:checked={tiktokAnonymized}
							class="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
						/>
						<span class="text-xs text-slate-700"
							>I've provided my anonymized data</span
						>
					</label>
					<a
						href={ANONYMIZER_URL}
						target="_blank"
						rel="noopener noreferrer"
						class="flex gap-2 justify-center items-center px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
					>
						Go to Anonymizer tool
						<ExternalLink class="w-3.5 h-3.5" />
					</a>
				{/if}
			{/if}
		</section>

		<!-- YouTube section -->
		<section class="px-4 py-3 space-y-2.5 bg-white rounded-lg border border-slate-200">
			<div class="flex items-center gap-2">
				<h2 class="text-sm font-medium text-slate-800">Your YouTube data</h2>
				<span class="px-1.5 py-0.5 text-[10px] font-medium text-red-600 bg-red-50 rounded">Only for YouTube account holders</span>
			</div>
			<StageTracker
				stages={HUB_STAGES}
				activeIndex={stageIndex(youtubeState)}
			/>

			{#if youtubeState === "needs-permission"}
				<p class="text-xs text-slate-500">
					To help you request your YouTube data, please grant us
					permission to see <span class="font-medium">takeout.google.com</span>,
					so we can walk you through the process.
				</p>
				<button
					on:click={grantYoutube}
					class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
				>
					Grant permission to Google Takeout
				</button>
				<p class="text-xs text-center text-slate-400">
					We'll only be able to see the site, not any of your personal data
				</p>
			{:else if youtubeState === "data-requested"}
				<p class="text-xs text-slate-500">
					You've requested your YouTube data. It may take a couple of days for
					Google to provide it to you.
				</p>
				<label class="flex gap-2.5 items-center cursor-pointer">
					<input
						type="checkbox"
						bind:checked={youtubeDownloaded}
						class="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
					/>
					<span class="text-xs text-slate-700"
						>Google have provided my YouTube data and I've downloaded it</span
					>
				</label>
				{#if youtubeDownloaded}
					<button
						on:click={goToAnonymizeYoutube}
						class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
					>
						Next: Anonymize your data
					</button>
				{:else}
					<button
						on:click={goToYoutube}
						class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
					>
						Check your data request
					</button>
				{/if}
			{:else if youtubeState === "permission-granted"}
				<p class="text-xs text-slate-500">
					<span class="font-medium text-slate-700">Next step:</span> we'll walk you through
					getting your data from YouTube in Google Takeout.
				</p>
				<button
					on:click={goToYoutube}
					class="px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
				>
					Go to Google Takeout
				</button>
			{:else if youtubeState === "anonymize"}
				<p class="text-xs text-slate-500">
					A completely anonymized version of your data will help us improve
					our tools for exporting your data. You'll be taken to
					our external tool, which only sees your data in the browser. Follow
					the instructions there to anonymize and provide your data.
				</p>
				{#if youtubeAnonymized}
					<p class="text-sm font-medium text-green-600">
						You're all done with your YouTube data export! Feel free to delete
						this extension.
					</p>
				{:else}
					<label class="flex gap-2.5 items-center cursor-pointer">
						<input
							type="checkbox"
							bind:checked={youtubeAnonymized}
							class="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
						/>
						<span class="text-xs text-slate-700"
							>I've provided my anonymized data</span
						>
					</label>
					<a
						href={ANONYMIZER_URL}
						target="_blank"
						rel="noopener noreferrer"
						class="flex gap-2 justify-center items-center px-4 py-2.5 w-full text-sm font-medium text-white rounded-lg transition-colors bg-slate-900 hover:bg-slate-800"
					>
						Go to Anonymizer tool
						<ExternalLink class="w-3.5 h-3.5" />
					</a>
				{/if}
			{/if}
		</section>

		<!-- Debug panel -->
		<details
			class="rounded-lg border border-dashed border-slate-300 bg-slate-50"
		>
			<summary
				class="px-4 py-3 text-sm cursor-pointer select-none text-slate-500 hover:text-slate-700"
			>
				Debug Panel
			</summary>
			<div class="px-4 pt-2 pb-4 space-y-3">
				<!-- State override controls -->
				<div class="pb-3 space-y-2 border-b border-slate-200">
					<p class="text-xs font-medium tracking-wide uppercase text-slate-500">
						Override state
					</p>
					<div class="flex gap-3 items-center">
						<label for="debug-tiktok-state" class="w-16 text-xs text-slate-500">TikTok:</label>
						<select
							id="debug-tiktok-state"
							on:change={setTiktokState}
							class="flex-1 px-2 py-1 text-xs bg-white rounded border border-slate-200 text-slate-700"
						>
							{#each ALL_STATES as s}
								<option value={s} selected={s === tiktokState}>{s}</option>
							{/each}
						</select>
					</div>
					<div class="flex gap-3 items-center">
						<label for="debug-youtube-state" class="w-16 text-xs text-slate-500">YouTube:</label>
						<select
							id="debug-youtube-state"
							on:change={setYoutubeState}
							class="flex-1 px-2 py-1 text-xs bg-white rounded border border-slate-200 text-slate-700"
						>
							{#each ALL_STATES as s}
								<option value={s} selected={s === youtubeState}>{s}</option>
							{/each}
						</select>
					</div>
				</div>

				<div class="flex justify-between items-center">
					<div class="text-sm">
						<span class="text-slate-500">TikTok:</span>
						<span
							class="ml-1 font-mono text-xs {tiktokState === 'data-requested'
								? 'text-green-600'
								: tiktokState === 'permission-granted'
									? 'text-blue-600'
									: 'text-slate-400'}"
						>
							{tiktokState}
						</span>
					</div>
					<div class="flex gap-2">
						{#if tiktokTimestamp}
							<button
								on:click={clearTiktokTimestamp}
								class="px-3 py-1 text-xs font-medium text-orange-600 bg-orange-50 rounded transition-colors hover:bg-orange-100"
							>
								Clear timestamp
							</button>
						{/if}
						{#if tiktokState !== "needs-permission"}
							<button
								on:click={revokeTiktok}
								class="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded transition-colors hover:bg-red-100"
							>
								Remove permission
							</button>
						{/if}
					</div>
				</div>
				{#if tiktokTimestamp}
					<div class="font-mono text-xs text-slate-400">
						Requested: {new Date(tiktokTimestamp).toLocaleString()}
					</div>
				{/if}
				<div class="flex justify-between items-center">
					<div class="text-sm">
						<span class="text-slate-500">YouTube:</span>
						<span
							class="ml-1 font-mono text-xs {youtubeState === 'data-requested'
								? 'text-green-600'
								: youtubeState === 'permission-granted'
									? 'text-blue-600'
									: 'text-slate-400'}"
						>
							{youtubeState}
						</span>
					</div>
					<div class="flex gap-2">
						{#if youtubeTimestamp}
							<button
								on:click={clearYoutubeTimestamp}
								class="px-3 py-1 text-xs font-medium text-orange-600 bg-orange-50 rounded transition-colors hover:bg-orange-100"
							>
								Clear timestamp
							</button>
						{/if}
						{#if youtubeState !== "needs-permission"}
							<button
								on:click={revokeYoutube}
								class="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded transition-colors hover:bg-red-100"
							>
								Remove permission
							</button>
						{/if}
					</div>
				</div>
				{#if youtubeTimestamp}
					<div class="font-mono text-xs text-slate-400">
						Requested: {new Date(youtubeTimestamp).toLocaleString()}
					</div>
				{/if}
			</div>
		</details>
	</div>
</main>
