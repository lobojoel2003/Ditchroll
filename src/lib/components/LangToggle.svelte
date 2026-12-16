<script lang="ts">
	import { page } from '$app/state';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import Globe from '@lucide/svelte/icons/globe';

	let { compact = false }: { compact?: boolean } = $props();
	const i18n = getI18n();
	const other = $derived(i18n.locale === 'es' ? 'en' : 'es');
</script>

<form method="POST" action="/lang" class="lang">
	<input type="hidden" name="to" value={other} />
	<input type="hidden" name="next" value={page.url.pathname + page.url.search} />
	<button class="btn btn-sm btn-ghost" type="submit" lang={other} aria-label={i18n.t('lang.label')}>
		<Globe size={16} />
		{#if !compact}<span>{i18n.t('lang.switch')}</span>{:else}<span>{other.toUpperCase()}</span>{/if}
	</button>
</form>

<style>
	.lang {
		display: inline-flex;
	}
</style>
