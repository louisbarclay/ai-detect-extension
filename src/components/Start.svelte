<script lang="ts">
	import { onMount } from "svelte";
	import browser from "webextension-polyfill";

	let showArrow = true;
	let hasPinned = false;

	onMount(() => {
		const timer = setTimeout(() => {
			showArrow = false;
		}, 20000);
		return () => clearTimeout(timer);
	});

	const hubUrl = browser.runtime.getURL("hub/index.html");
</script>

<main class="flex items-center justify-center min-h-screen p-6">
	<div class="w-full max-w-xl space-y-6">
		<img src="/icon.svg" alt="Your Data" class="h-8 w-8" />
		<h1 class="text-2xl font-semibold tracking-tight text-slate-900">
			Requesting your data from TikTok and YouTube
		</h1>

		<p class="text-sm text-slate-500 leading-relaxed">
			This extension helps you get your data from TikTok and YouTube,
			including things like your watch history, uploads, comments, and
			more.
		</p>

		<!-- Steps box -->
		<div
			class="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
		>
			<div class="flex gap-3">
				<span class="text-xl shrink-0">&#x1F50D;</span>
				<div>
					<p class="font-medium text-slate-800">Find</p>
					<p class="text-slate-500 text-sm">
						The right place to download your data, and request the
						download
					</p>
				</div>
			</div>
			<div class="flex gap-3">
				<span class="text-xl shrink-0">&#x23F0;</span>
				<div>
					<p class="font-medium text-slate-800">Remind</p>
					<p class="text-slate-500 text-sm">
						You to check back and download it later
					</p>
					<p class="text-slate-400 text-xs mt-1">
						It usually takes a day or so for your download to be
						ready, so it's easy to forget
					</p>
				</div>
			</div>
			<div class="flex gap-3">
				<span class="text-xl shrink-0">&#x1F4E6;</span>
				<div>
					<p class="font-medium text-slate-800">Use</p>
					<p class="text-slate-500 text-sm">
						Gives you some options of what to do with your data
					</p>
				</div>
			</div>
		</div>

		<!-- Pin extension instruction -->
		<div
			class="rounded-lg border border-amber-200 bg-amber-50 p-5 space-y-2"
		>
			<p class="font-medium text-slate-800">
				&#x26A0;&#xFE0F; Before we get started, please pin the extension
				icon to your browser
			</p>
			<p class="text-sm text-slate-500 leading-relaxed">
				Open your extensions by clicking the <strong>jigsaw puzzle icon</strong>
				in the top-right of your browser, then click the
				<strong>pin icon</strong> next to 'Your Data'. This way you'll see
				a reminder to download your data when it's ready.
			</p>
		</div>

		<!-- Pin confirmation checkbox -->
		<label class="flex items-center gap-3 cursor-pointer">
			<input
				type="checkbox"
				bind:checked={hasPinned}
				class="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
			/>
			<span class="text-sm text-slate-700">I have pinned the extension icon</span>
		</label>

		<!-- CTA -->
		{#if hasPinned}
			<a
				href={hubUrl}
				class="block w-full px-4 py-3 text-center text-white bg-slate-900 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
			>
				Next: Your Data Hub
			</a>
		{:else}
			<div
				class="w-full px-4 py-3 text-center text-white bg-slate-300 rounded-lg text-sm font-medium cursor-not-allowed"
			>
				Next: Your Data Hub
			</div>
		{/if}
	</div>
</main>

<!-- Animated arrow pointing to puzzle icon area -->
{#if showArrow}
	<div
		class="fixed top-3 right-14 z-50 flex flex-col items-center pointer-events-none"
	>
		<svg
			class="w-10 h-10 text-slate-900 animate-bounce"
			fill="none"
			viewBox="0 0 24 24"
			stroke="currentColor"
			stroke-width="2.5"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M12 19V5" />
			<path d="M5 12L12 5L19 12" />
		</svg>
		<span
			class="mt-1 px-3 py-1 bg-slate-900 text-white text-xs font-medium rounded-full shadow-lg whitespace-nowrap"
		>
			Pin extension here!
		</span>
	</div>
{/if}
