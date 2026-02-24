<script lang="ts">
	export let stages: string[];
	export let activeIndex: number;
</script>

<div class="flex items-center py-3">
	{#each stages as label, i}
		{#if i > 0}
			<div
				class="flex-1 h-px mx-1.5 {i <= activeIndex ? 'bg-slate-300' : 'bg-slate-200'}"
			></div>
		{/if}
		<div class="flex items-center gap-1.5">
			<div
				class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0
					{i === activeIndex
					? 'bg-slate-900 text-white'
					: i < activeIndex
						? 'bg-slate-300 text-white'
						: 'bg-slate-200 text-slate-400'}"
			>
				{i + 1}
			</div>
			<span
				class="text-xs whitespace-nowrap
					{i === activeIndex
					? 'text-slate-800 font-semibold'
					: 'text-slate-400'}"
			>
				{label}
			</span>
		</div>
	{/each}
</div>
