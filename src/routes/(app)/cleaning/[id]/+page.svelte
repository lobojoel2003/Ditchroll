<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import Search from '@lucide/svelte/icons/search';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import Gavel from '@lucide/svelte/icons/gavel';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const e = $derived(data.event);
	const canWrite = $derived(data.perms.includes('cleaning.write'));
	const canFine = $derived(canWrite && data.perms.includes('money.write'));
	let query = $state('');

	const present = $derived(data.roster.filter((r) => r.checkedInAt));
	const totals = $derived({
		owed: data.roster.reduce((a, r) => a + r.owed, 0),
		provided: data.roster.reduce((a, r) => a + r.provided, 0),
		fines: data.roster.reduce((a, r) => a + r.fineCents, 0)
	});
	const rows = $derived(
		data.roster.filter((r) =>
			`${r.firstName} ${r.lastName}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
</script>

<svelte:head><title>{e.name} · {i18n.t('nav.cleaning')}</title></svelte:head>

<div class="page">
	<a class="small" href="/cleaning">← {i18n.t('nav.cleaning')}</a>
	<PageHeader
		title={e.name}
		subtitle={`${i18n.date(e.date, { dateStyle: 'full' })} · ${e.meetTime}${e.location ? ` · ${e.location}` : ''}`}
	>
		{#snippet actions()}
			<span class="badge {e.status === 'open' ? 'water' : ''}">
				{i18n.t(`cleaning.status.${e.status}` as MessageKey)}
			</span>
			{#if e.status === 'open'}<a class="btn btn-accent" href="/field">
					<Smartphone size={18} />
					{i18n.t('cleaning.openField')}
				</a>{/if}
			<a class="btn" href="/roll/cards.pdf" target="_blank" rel="noopener">
				<QrCode size={18} />
				{i18n.t('roll.cards')}
			</a>
			{#if canWrite}
				<form method="POST" action="?/status" use:enhance>
					<input type="hidden" name="status" value={e.status === 'open' ? 'closed' : 'open'} />
					<button class="btn" type="submit">
						{e.status === 'open' ? i18n.t('cleaning.close') : i18n.t('cleaning.reopen')}
					</button>
				</form>
			{/if}
		{/snippet}
	</PageHeader>

	<div class="stack">
		<Flash {form} />
		<div class="grid grid-stats">
			<Stat
				label={i18n.t('field.signedIn')}
				value={`${present.length} / ${data.roster.length}`}
				tone="var(--water)"
			/>
			<Stat
				label={i18n.t('cleaning.provided')}
				value={`${totals.provided} / ${totals.owed}`}
				tone="var(--sage)"
				hint="peones"
			/>
			<Stat
				label={i18n.t('cleaning.fine')}
				value={i18n.money(totals.fines)}
				tone="var(--adobe)"
				hint={`${i18n.money(data.finePerPeon)} × ${i18n.t('cleaning.missing').toLowerCase()}`}
			/>
		</div>

		{#if canFine}
			<section class="card row between">
				<div>
					<h2 style="margin: 0">
						<Gavel size={20} />
						{e.finesAssessedAt ? i18n.t('cleaning.reassess') : i18n.t('cleaning.assess')}
					</h2>
					<p class="small muted" style="margin: 0.3rem 0 0">
						{#if e.finesAssessedAt}
							{i18n.t('cleaning.assessed', {
								date: i18n.date(e.finesAssessedAt),
								count: data.fines.count,
								total: i18n.money(data.fines.totalCents)
							})}
						{:else}
							{i18n.t('cleaning.assessHelp', { fine: i18n.money(data.finePerPeon) })}
						{/if}
					</p>
				</div>
				<form
					method="POST"
					action="?/assess"
					use:enhance
					onsubmit={(ev) => {
						if (!confirm(i18n.t('cleaning.assessHelp', { fine: i18n.money(data.finePerPeon) })))
							ev.preventDefault();
					}}
				>
					<button class="btn btn-accent" type="submit">
						{e.finesAssessedAt ? i18n.t('cleaning.reassess') : i18n.t('cleaning.assess')}
					</button>
				</form>
			</section>
		{/if}

		<section class="card card-flush">
			<div class="card-header">
				<label class="search">
					<Search size={18} />
					<span class="sr-only">{i18n.t('common.search')}</span>
					<input type="search" bind:value={query} placeholder={i18n.t('cleaning.manual')} />
				</label>
			</div>
			<div class="table-wrap" style="margin-top: 0.8rem">
				<table>
					<thead>
						<tr>
							<th>{i18n.t('roll.parciante')}</th>
							<th class="num">{i18n.t('cleaning.owed')}</th>
							<th class="num">{i18n.t('cleaning.provided')}</th>
							<th class="num">{i18n.t('cleaning.missing')}</th>
							<th class="num">{i18n.t('cleaning.fine')}</th>
							<th>{i18n.t('common.status')}</th>
						</tr>
					</thead>
					<tbody>
						{#each rows as r (r.parcianteId)}
							<tr>
								<td>
									<a class="cell-link" href="/roll/{r.parcianteId}">{r.lastName}, {r.firstName}</a>
								</td>
								<td class="num">{r.owed}</td>
								<td class="num">
									{#if canWrite}
										<form method="POST" action="?/checkIn" use:enhance class="peones">
											<input type="hidden" name="parcianteId" value={r.parcianteId} />
											<input
												name="peones"
												type="number"
												min="0"
												max="50"
												value={r.provided}
												aria-label={i18n.t('field.peones')}
												onchange={(ev) => ev.currentTarget.form?.requestSubmit()}
											/>
										</form>
									{:else}{r.provided}{/if}
								</td>
								<td class="num">{r.missing || '—'}</td>
								<td class="num">{r.fineCents ? i18n.money(r.fineCents) : '—'}</td>
								<td>
									{#if r.checkedInAt}
										<span class="badge sage">
											{i18n.time(r.checkedInAt)} · {i18n.t(
												`cleaning.method.${r.method ?? 'manual'}` as MessageKey
											)}
										</span>
										{#if canWrite}
											<form method="POST" action="?/remove" use:enhance style="display: inline">
												<input type="hidden" name="parcianteId" value={r.parcianteId} />
												<button
													class="btn btn-sm btn-ghost"
													type="submit"
													title={i18n.t('cleaning.remove')}
												>
													×
												</button>
											</form>
										{/if}
									{:else if canWrite}
										<form method="POST" action="?/checkIn" use:enhance>
											<input type="hidden" name="parcianteId" value={r.parcianteId} />
											<input type="hidden" name="peones" value={Math.max(1, r.owed)} />
											<button class="btn btn-sm" type="submit">{i18n.t('field.signIn')}</button>
										</form>
									{:else}—{/if}
								</td>
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr>
							<td>{i18n.t('common.total')}</td>
							<td class="num">{totals.owed}</td>
							<td class="num">{totals.provided}</td>
							<td class="num">{Math.max(0, totals.owed - totals.provided)}</td>
							<td class="num">{i18n.money(totals.fines)}</td>
							<td></td>
						</tr>
					</tfoot>
				</table>
			</div>
		</section>

		{#if canWrite}
			<div>
				<ConfirmButton action="?/delete" message={i18n.t('common.confirmDelete')}>
					{i18n.t('common.delete')}
				</ConfirmButton>
			</div>
		{/if}
	</div>
</div>

<style>
	.peones input {
		width: 4.2rem !important;
		min-height: 2rem !important;
		padding: 0.2rem 0.4rem !important;
		text-align: right;
	}
</style>
