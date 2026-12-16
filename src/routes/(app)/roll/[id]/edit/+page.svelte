<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ParcianteForm from '#lib/components/ParcianteForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const values = $derived(form?.values ?? data.parciante);
</script>

<svelte:head><title>{i18n.t('roll.edit')} · Ditchroll</title></svelte:head>

<div class="page page-narrow">
	<a class="small" href="/roll/{data.parciante.id}">
		← {data.parciante.firstName}
		{data.parciante.lastName}
	</a>
	<PageHeader title={i18n.t('roll.edit')} />
	<form method="POST" class="card" use:enhance>
		<ParcianteForm {values} errors={form?.errors ?? {}} />
		<div class="form-actions">
			<button class="btn btn-primary" type="submit">{i18n.t('common.save')}</button>
			<a class="btn btn-ghost" href="/roll/{data.parciante.id}">{i18n.t('common.cancel')}</a>
		</div>
	</form>
</div>
