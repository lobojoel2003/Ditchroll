<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import LedgerCategory from '#lib/components/LedgerCategory.svelte';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Plus from '@lucide/svelte/icons/plus';
	import FileDown from '@lucide/svelte/icons/file-down';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const canWrite = $derived(data.perms.includes('money.write'));
	const v = $derived((form && 'values' in form ? form.values : {}) as Record<string, string>);

	const income = $derived(
		data.totals.filter((x) => x.kind === 'income').sort((a, b) => b.total - a.total)
	);
	const expense = $derived(
		data.totals.filter((x) => x.kind === 'expense').sort((a, b) => b.total - a.total)
	);
	const totalIn = $derived(income.reduce((a, x) => a + x.total, 0));
	const totalOut = $derived(expense.reduce((a, x) => a + x.total, 0));
	const maxCat = $derived(Math.max(1, ...data.totals.map((x) => x.total)));
	const cat = (c: string) => i18n.t(`ledger.cat.${c}` as MessageKey);
</script>

<svelte:head><title>{i18n.t('nav.ledger')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.money')}
		title={i18n.t('ledger.title')}
		subtitle={i18n.t('ledger.subtitle')}
	>
		{#snippet actions()}
			<form method="GET">
				<label class="sr-only" for="fy">{i18n.t('reports.fiscalYear')}</label>
				<select
					id="fy"
					name="fy"
					onchange={(e) => e.currentTarget.form?.requestSubmit()}
					style="width: auto"
				>
					{#each [data.currentFy, data.currentFy - 1, data.currentFy - 2, data.currentFy - 3] as y (y)}
						<option value={y} selected={y === data.fy}>
							{i18n.t('ledger.fiscalYear', { year: y })}
						</option>
					{/each}
				</select>
			</form>
			<a class="btn" href="/reports/ledger.csv?fy={data.fy}"><FileDown size={18} /> CSV</a>
		{/snippet}
	</PageHeader>

	<div class="stack">
		<Flash {form} />
		<div class="grid grid-stats">
			<Stat
				label={i18n.t('reports.beginningCash')}
				value={i18n.money(data.opening)}
				tone="var(--muted)"
				hint={i18n.date(data.start)}
			/>
			<Stat label={i18n.t('ledger.income')} value={i18n.money(totalIn)} tone="var(--sage)" />
			<Stat label={i18n.t('ledger.expense')} value={i18n.money(totalOut)} tone="var(--adobe)" />
			<Stat
				label={i18n.t('reports.endingCash')}
				value={i18n.money(data.opening + totalIn - totalOut)}
				tone="var(--water)"
				hint={`${i18n.t('ledger.net')}: ${i18n.money(totalIn - totalOut)}`}
			/>
		</div>

		<div class="split">
			<section class="card card-flush">
				<div class="card-header">
					<h2><BookOpen size={20} /> {i18n.t('ledger.fiscalYear', { year: data.fy })}</h2>
					<span class="small muted">
						{i18n.t('reports.period', { start: i18n.date(data.start), end: i18n.date(data.end) })}
					</span>
				</div>
				{#if data.entries.length}
					<div class="table-wrap" style="margin-top: 0.8rem">
						<table>
							<thead>
								<tr>
									<th>{i18n.t('common.date')}</th><th>{i18n.t('common.description')}</th><th>
										{i18n.t('ledger.category')}
									</th><th class="num">{i18n.t('ledger.income')}</th><th class="num">
										{i18n.t('ledger.expense')}
									</th>{#if canWrite}<th></th>{/if}
								</tr>
							</thead>
							<tbody>
								{#each data.entries as e (e.id)}
									<tr class:is-voided={e.voided}>
										<td class="nowrap">{i18n.date(e.date)}</td>
										<td>
											{e.description}
											<div class="small muted">
												{e.payee}{e.reference ? ` · #${e.reference}` : ''}{#if e.paymentId}
													· <span class="badge water">{i18n.t('ledger.auto')}</span>{/if}
											</div>
										</td>
										<td class="small">{cat(e.category)}</td>
										<td class="num">{e.kind === 'income' ? i18n.money(e.amountCents) : ''}</td>
										<td class="num">{e.kind === 'expense' ? i18n.money(e.amountCents) : ''}</td>
										{#if canWrite}
											<td class="right">
												{#if !e.voided && !e.paymentId}
													<ConfirmButton
														action="?/void"
														className="btn btn-sm btn-ghost"
														message={i18n.t('common.confirmDelete')}
														fields={{ id: e.id }}
													>
														{i18n.t('common.void')}
													</ConfirmButton>
												{/if}
											</td>
										{/if}
									</tr>
								{/each}
							</tbody>
							<tfoot>
								<tr>
									<td colspan="3">{i18n.t('common.total')}</td><td class="num">
										{i18n.money(totalIn)}
									</td><td class="num">{i18n.money(totalOut)}</td>{#if canWrite}<td></td>{/if}
								</tr>
							</tfoot>
						</table>
					</div>
				{:else}
					<Empty message={i18n.t('ledger.empty')}>
						{#snippet icon()}<BookOpen size={40} />{/snippet}
					</Empty>
				{/if}
			</section>

			<div class="stack">
				<section class="card">
					<div class="card-header"><h2>{i18n.t('ledger.byCategory')}</h2></div>
					<div class="bars">
						{#each [...income.map( (x) => ({ ...x, tone: 'var(--sage)' }) ), ...expense.map( (x) => ({ ...x, tone: 'var(--adobe)' }) )] as x (x.kind + x.category)}
							<div class="bar">
								<div class="row between small">
									<span>{cat(x.category)}</span><strong class="num">{i18n.money(x.total)}</strong>
								</div>
								<div class="meter">
									<span style="width: {(x.total / maxCat) * 100}%; background: {x.tone}"></span>
								</div>
							</div>
						{:else}
							<p class="muted">{i18n.t('ledger.empty')}</p>
						{/each}
					</div>
				</section>

				{#if canWrite}
					<section class="card">
						<div class="card-header"><h2><Plus size={20} /> {i18n.t('ledger.add')}</h2></div>
						<form method="POST" action="?/add" use:enhance>
							<div class="form-grid">
								<LedgerCategory />
								<label class="field">
									<span>{i18n.t('common.date')}</span><input
										name="date"
										type="date"
										required
										value={v.date ?? data.today}
									/>
								</label>
								<label class="field">
									<span>{i18n.t('common.amount')}</span><input
										name="amount"
										inputmode="decimal"
										required
										placeholder="0.00"
										value={v.amount ?? ''}
									/>
								</label>
								<label class="field wide">
									<span>{i18n.t('common.description')}</span><input
										name="description"
										required
										value={v.description ?? ''}
									/>
								</label>
								<label class="field">
									<span>{i18n.t('ledger.payee')}</span><input name="payee" value={v.payee ?? ''} />
								</label>
								<label class="field">
									<span>{i18n.t('ledger.reference')}</span><input
										name="reference"
										value={v.reference ?? ''}
									/>
								</label>
							</div>
							<div class="form-actions">
								<button class="btn btn-primary" type="submit">{i18n.t('common.save')}</button>
							</div>
						</form>
					</section>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	.bars {
		display: grid;
		gap: 0.75rem;
	}

	.bar .meter {
		height: 8px;
		margin-top: 0.25rem;
	}
</style>
