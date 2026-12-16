<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ParcianteForm from '#lib/components/ParcianteForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const i18n = getI18n();
</script>

<svelte:head><title>{i18n.t('roll.new')} · Ditchroll</title></svelte:head>

<div class="page page-narrow">
	<a class="small" href="/roll">← {i18n.t('nav.roll')}</a>
	<PageHeader title={i18n.t('roll.new')} />
	<form method="POST" class="card" use:enhance>
		<ParcianteForm values={form?.values ?? {}} errors={form?.errors ?? {}} />
		<div class="form-actions">
			<button class="btn btn-primary" type="submit">{i18n.t('common.save')}</button>
			<a class="btn btn-ghost" href="/roll">{i18n.t('common.cancel')}</a>
		</div>
	</form>
</div>
