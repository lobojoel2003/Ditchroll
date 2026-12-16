<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		action,
		message,
		className = 'btn btn-sm btn-danger',
		fields = {},
		children
	}: {
		action: string;
		message: string;
		className?: string;
		fields?: Record<string, string | number>;
		children: Snippet;
	} = $props();
</script>

<form
	method="POST"
	{action}
	onsubmit={(e) => {
		if (!confirm(message)) e.preventDefault();
	}}
>
	{#each Object.entries(fields) as [name, value] (name)}
		<input type="hidden" {name} {value} />
	{/each}
	<button class={className} type="submit">{@render children()}</button>
</form>
