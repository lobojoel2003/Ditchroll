<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		label,
		value,
		tone = 'var(--water)',
		icon,
		hint
	}: { label: string; value: string; tone?: string; icon?: Snippet; hint?: string } = $props();
</script>

<div class="card stat" style="--tone: {tone}">
	<span class="label">
		{#if icon}{@render icon()}{/if}{label}
	</span>
	<span class="value">{value}</span>
	{#if hint}<span class="small muted">{hint}</span>{/if}
</div>
