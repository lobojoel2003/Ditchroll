<script lang="ts">
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';

	let { form }: { form?: { success?: string; error?: string } | null } = $props();
</script>

{#if form?.success}
	<div class="alert success" role="status"><CircleCheck size={20} />{form.success}</div>
{:else if form?.error}
	<div class="alert error" role="alert"><CircleAlert size={20} />{form.error}</div>
{/if}
