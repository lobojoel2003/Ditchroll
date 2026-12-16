<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import Search from '@lucide/svelte/icons/search';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import FileDown from '@lucide/svelte/icons/file-down';
	import Users from '@lucide/svelte/icons/users';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();

	// Filter as the user types, without the navigation ever overwriting the search box.
	let q = $derived(data.q);
	let timer: ReturnType<typeof setTimeout> | undefined;
	function search(form: HTMLFormElement | null) {
		clearTimeout(timer);
		timer = setTimeout(() => form?.requestSubmit(), 250);
	}
	const canWrite = $derived(data.perms.includes('roll.write'));
	const canMoney = $derived(data.perms.includes('money.read'));

	const totals = $derived({
		acres: data.rows.reduce((a, r) => a + r.acres, 0),
		shares: data.rows.reduce((a, r) => a + r.shares, 0),
		balance: data.rows.reduce((a, r) => a + r.balanceCents, 0),
		labor: data.rows.reduce((a, r) => a + r.laborOwed, 0)
	});
</script>

<svelte:head><title>{i18n.t('nav.roll')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={data.acequiaName}
		title={i18n.t('roll.title')}
		subtitle={i18n.t('roll.subtitle')}
	>
		{#snippet actions()}
			<a class="btn" href="/roll/cards.pdf" target="_blank" rel="noopener">
				<QrCode size={18} />
				{i18n.t('roll.cards')}
			</a>
			{#if canMoney}<a class="btn" href="/roll/export.csv">
					<FileDown size={18} />
					{i18n.t('roll.export')}
				</a>{/if}
			{#if canWrite}<a class="btn btn-primary" href="/roll/new">
					<UserPlus size={18} />
					{i18n.t('roll.add')}
				</a>{/if}
		{/snippet}
	</PageHeader>

	<div class="card card-flush">
		<form class="row filters" method="GET" data-sveltekit-keepfocus data-sveltekit-replacestate>
			<label class="search">
				<Search size={18} />
				<span class="sr-only">{i18n.t('common.search')}</span>
				<input
					type="search"
					name="q"
					bind:value={q}
					placeholder={i18n.t('common.searchPlaceholder')}
					oninput={(e) => search(e.currentTarget.form)}
				/>
			</label>
			<label class="check small">
				<input
					type="checkbox"
					name="inactive"
					checked={data.includeInactive}
					onchange={(e) => e.currentTarget.form?.requestSubmit()}
				/>
				<span>{i18n.t('roll.showInactive')}</span>
			</label>
			<noscript>
				<button class="btn btn-sm" type="submit">{i18n.t('common.filter')}</button>
			</noscript>
		</form>

		{#if data.rows.length === 0}
			<Empty message={data.q ? i18n.t('roll.noMatch', { q: data.q }) : i18n.t('roll.empty')}>
				{#snippet icon()}<Users size={40} />{/snippet}
				{#if canWrite && !data.q}<a class="btn btn-primary" href="/roll/new">
						{i18n.t('roll.add')}
					</a>{/if}
			</Empty>
		{:else}
			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th>{i18n.t('roll.parciante')}</th>
							<th>{i18n.t('roll.tracts')}</th>
							<th class="num">{i18n.t('roll.acres')}</th>
							<th class="num">{i18n.t('roll.shares')}</th>
							<th class="num">{i18n.t('roll.labor')}</th>
							{#if canMoney}<th class="num">{i18n.t('roll.balance')}</th>{/if}
						</tr>
					</thead>
					<tbody>
						{#each data.rows as r (r.id)}
							<tr class:inactive={!r.active}>
								<td>
									<a class="cell-link" href="/roll/{r.id}">{r.lastName}, {r.firstName}</a>
									<div class="small muted">
										{r.phone || '—'} · {r.locale.toUpperCase()}{#if !r.active}
											· {i18n.t('common.inactive')}{/if}
									</div>
								</td>
								<td>
									{#each r.tracts.filter((t) => t.active) as t (t.id)}
										<div class="tract">
											{t.name}{#if t.waterRightFile}<span class="small muted">
													&nbsp;· {t.waterRightFile}
												</span>{/if}
										</div>
									{:else}
										<span class="muted">—</span>
									{/each}
								</td>
								<td class="num">{i18n.number(r.acres)}</td>
								<td class="num">{i18n.number(r.shares)}</td>
								<td class="num">{r.laborOwed}</td>
								{#if canMoney}
									<td class="num">
										{#if r.balanceCents > 0}<span class="badge adobe">
												{i18n.money(r.balanceCents)}
											</span>
										{:else if r.balanceCents < 0}<span class="badge sage">
												{i18n.money(r.balanceCents)}
											</span>
										{:else}<span class="muted">{i18n.money(0)}</span>{/if}
									</td>
								{/if}
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr>
							<td>{i18n.t('common.total')}: {data.rows.length}</td>
							<td></td>
							<td class="num">{i18n.number(totals.acres)}</td>
							<td class="num">{i18n.number(totals.shares)}</td>
							<td class="num">{totals.labor}</td>
							{#if canMoney}<td class="num">{i18n.money(totals.balance)}</td>{/if}
						</tr>
					</tfoot>
				</table>
			</div>
		{/if}
	</div>
</div>

<style>
	.filters {
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--line);
		justify-content: space-between;
	}

	.tract + .tract {
		margin-top: 0.15rem;
	}

	tr.inactive td {
		opacity: 0.6;
	}
</style>
