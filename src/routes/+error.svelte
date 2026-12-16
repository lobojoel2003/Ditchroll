<script lang="ts">
	import { page } from '$app/state';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';

	const i18n = getI18n();
</script>

<svelte:head><title>{page.status} · Ditchroll</title></svelte:head>

<main class="page page-narrow">
	<div class="card empty" style="padding: 3rem 1.5rem">
		<TriangleAlert size={40} />
		<h1>{page.status === 404 ? i18n.t('error.notFound') : i18n.t('error.title')}</h1>
		{#if page.status !== 404 && page.error?.message}
			<p class="muted">{page.error.message}</p>
		{/if}
		<a class="btn btn-primary" href="/">{i18n.t('error.home')}</a>
	</div>
</main>
