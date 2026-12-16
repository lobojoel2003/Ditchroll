<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Shovel from '@lucide/svelte/icons/shovel';
	import Plus from '@lucide/svelte/icons/plus';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const canWrite = $derived(data.perms.includes('cleaning.write'));
	const year = $derived(data.today.slice(0, 4));
	const v: Record<string, string> = $derived(form?.values ?? {});
</script>

<svelte:head><title>{i18n.t('nav.cleaning')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.water')}
		title={i18n.t('cleaning.title')}
		subtitle={i18n.t('cleaning.subtitle')}
	/>

	<div class="split">
		<section class="card card-flush">
			<div class="card-header"><h2><Shovel size={20} /> {i18n.t('nav.cleaning')}</h2></div>
			{#if data.events.length}
				<ul class="list events">
					{#each data.events as e (e.id)}
						<li>
							<div class="date">
								<span>{i18n.date(e.date, { month: 'short' })}</span>
								<strong>{e.date.slice(8, 10)}</strong>
							</div>
							<div class="grow">
								<a class="strong" href="/cleaning/{e.id}">{e.name}</a>
								<div class="small muted">
									{e.meetTime}{e.location ? ` · ${e.location}` : ''} · {i18n.t('dash.checkedIn', {
										count: e.present
									})} · {e.peones} peones
								</div>
							</div>
							<span class="badge {e.status === 'open' ? 'water' : ''}">
								{i18n.t(`cleaning.status.${e.status}` as MessageKey)}
							</span>
						</li>
					{/each}
				</ul>
			{:else}
				<Empty message={i18n.t('cleaning.empty')}>
					{#snippet icon()}<Shovel size={40} />{/snippet}
				</Empty>
			{/if}
		</section>

		{#if canWrite}
			<section class="card">
				<div class="card-header"><h2><Plus size={20} /> {i18n.t('cleaning.new')}</h2></div>
				<form method="POST" action="?/create" use:enhance class="stack">
					<label class="field">
						<span>{i18n.t('cleaning.name')}</span>
						<input
							name="name"
							required
							value={v.name ?? ''}
							placeholder={i18n.t('cleaning.namePlaceholder', { year })}
						/>
					</label>
					<div class="form-grid">
						<label class="field">
							<span>{i18n.t('common.date')}</span>
							<input name="date" type="date" required value={v.date ?? data.today} />
						</label>
						<label class="field">
							<span>{i18n.t('cleaning.meetTime')}</span>
							<input name="meetTime" type="time" value={v.meetTime ?? '07:00'} />
						</label>
					</div>
					<label class="field">
						<span>{i18n.t('common.location')}</span>
						<input name="location" value={v.location ?? ''} />
					</label>
					<div>
						<button class="btn btn-primary" type="submit">{i18n.t('common.create')}</button>
					</div>
				</form>
			</section>
		{/if}
	</div>
</div>

<style>
	.events li {
		padding: 0.9rem 1.25rem;
	}

	.date {
		display: grid;
		place-items: center;
		width: 3.2rem;
		padding: 0.3rem 0;
		border-radius: 10px;
		background: var(--adobe-soft);
		color: var(--adobe);
		line-height: 1.1;
	}

	.date span {
		font-size: 0.7rem;
		text-transform: uppercase;
		font-weight: 700;
	}

	.date strong {
		font-family: var(--font-display);
		font-size: 1.3rem;
	}
</style>
