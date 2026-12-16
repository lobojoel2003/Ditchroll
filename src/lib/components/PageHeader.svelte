<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		subtitle,
		eyebrow,
		actions
	}: { title: string; subtitle?: string; eyebrow?: string; actions?: Snippet } = $props();
</script>

<header class="page-header">
	<div>
		{#if eyebrow}<div class="eyebrow">{eyebrow}</div>{/if}
		<h1>{title}</h1>
		{#if subtitle}<p>{subtitle}</p>{/if}
	</div>
	{#if actions}
		<div class="row no-print">{@render actions()}</div>
	{/if}
</header>
