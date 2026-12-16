<script lang="ts">
	import type { Snippet } from 'svelte';

	let { message, icon, children }: { message: string; icon?: Snippet; children?: Snippet } =
		$props();
</script>

<div class="empty">
	{#if icon}{@render icon()}{/if}
	<p>{message}</p>
	{#if children}{@render children()}{/if}
</div>
