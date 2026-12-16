<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Landmark from '@lucide/svelte/icons/landmark';
	import FileText from '@lucide/svelte/icons/file-text';
	import FileDown from '@lucide/svelte/icons/file-down';
	import Users from '@lucide/svelte/icons/users';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Archive from '@lucide/svelte/icons/archive';
	import Receipt from '@lucide/svelte/icons/receipt';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const c = $derived(data.cert);
	const cat = (x: string) => i18n.t(`ledger.cat.${x}` as MessageKey);
	const tierText = $derived(
		c.tier === 1
			? i18n.t('reports.tier1', { max: i18n.money(data.thresholds.tier1) })
			: c.tier === 2
				? i18n.t('reports.tier2', {
						min: i18n.money(data.thresholds.tier1),
						max: i18n.money(data.thresholds.tier2)
					})
				: i18n.t('reports.tier3', { min: i18n.money(data.thresholds.tier2) })
	);
	const fillPct = $derived(
		Math.min(100, (c.tierRevenueCents / Math.max(1, data.thresholds.tier2)) * 100)
	);
	const tier1Pct = $derived((data.thresholds.tier1 / Math.max(1, data.thresholds.tier2)) * 100);
</script>

<svelte:head><title>{i18n.t('nav.reports')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.money')}
		title={i18n.t('reports.title')}
		subtitle={i18n.t('reports.subtitle')}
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
		{/snippet}
	</PageHeader>

	<div class="stack">
		<section class="card cert">
			<div class="card-header">
				<h2><Landmark size={20} /> {i18n.t('reports.certification')}</h2>
				<a
					class="btn btn-primary"
					href="/reports/certification.pdf?fy={data.fy}"
					target="_blank"
					rel="noopener"
				>
					<FileText size={18} />
					{i18n.t('common.downloadPdf')}
				</a>
			</div>
			<p class="small muted">
				{i18n.t('reports.certificationHelp')} · {i18n.t('reports.period', {
					start: i18n.date(c.start),
					end: i18n.date(c.end)
				})}
			</p>

			<div class="tier">
				<div class="tier-badge">{i18n.t('reports.tier', { tier: c.tier })}</div>
				<div>
					<p class="strong" style="margin: 0">{tierText}</p>
					<p class="small muted" style="margin: 0.2rem 0 0">{i18n.t('reports.tierCheck')}</p>
				</div>
			</div>
			<div class="scale" aria-hidden="true">
				<div class="fill" style="width: {fillPct}%"></div>
				<div class="tick" style="left: {tier1Pct}%">
					<span>{i18n.money(data.thresholds.tier1)}</span>
				</div>
				<div class="tick" style="left: 100%"><span>{i18n.money(data.thresholds.tier2)}</span></div>
			</div>

			<div class="grid grid-2" style="margin-top: 2rem">
				<div>
					<h3>{i18n.t('reports.revenue')}</h3>
					<table>
						<tbody>
							{#each c.revenue as r (r.category)}<tr>
									<td>{cat(r.category)}</td><td class="num">{i18n.money(r.cents)}</td>
								</tr>{/each}
						</tbody>
						<tfoot>
							<tr>
								<td>{i18n.t('common.total')}</td><td class="num">
									{i18n.money(c.totalRevenueCents)}
								</td>
							</tr>
							<tr>
								<td>
									{i18n.t('reports.tierRevenue')}
									<div class="small muted" style="font-weight: 400">
										{i18n.t('reports.tierRevenueHelp')}
									</div>
								</td><td class="num">{i18n.money(c.tierRevenueCents)}</td>
							</tr>
						</tfoot>
					</table>
				</div>
				<div>
					<h3>{i18n.t('reports.expenditures')}</h3>
					<table>
						<tbody>
							{#each c.expenditures as r (r.category)}<tr>
									<td>{cat(r.category)}</td><td class="num">{i18n.money(r.cents)}</td>
								</tr>{/each}
						</tbody>
						<tfoot>
							<tr>
								<td>{i18n.t('common.total')}</td><td class="num">
									{i18n.money(c.totalExpenditureCents)}
								</td>
							</tr>
						</tfoot>
					</table>
					<dl class="dl" style="margin-top: 1rem">
						<dt>{i18n.t('reports.beginningCash')}</dt>
						<dd class="num" style="text-align: left">{i18n.money(c.beginningCashCents)}</dd>
						<dt>{i18n.t('reports.endingCash')}</dt>
						<dd class="num" style="text-align: left">
							<strong>{i18n.money(c.endingCashCents)}</strong>
						</dd>
					</dl>
				</div>
			</div>
		</section>

		<div class="grid grid-2">
			<a class="card export" href="/roll/export.csv">
				<Users size={28} />
				<span>
					<strong>{i18n.t('reports.membership')}</strong><small>
						{i18n.t('reports.membershipHelp')}
					</small>
				</span>
				<FileDown size={20} />
			</a>
			<a class="card export" href="/reports/ledger.csv?fy={data.fy}">
				<BookOpen size={28} />
				<span>
					<strong>{i18n.t('reports.ledgerCsv')}</strong><small>
						{i18n.t('reports.ledgerHelp')}
					</small>
				</span>
				<FileDown size={20} />
			</a>
			<a class="card export" href="/reports/receipts.csv">
				<Receipt size={28} />
				<span>
					<strong>{i18n.t('reports.receiptsCsv')}</strong><small>
						{i18n.t('reports.receiptsHelp')}
					</small>
				</span>
				<FileDown size={20} />
			</a>
			<a class="card export" href="/reports/assets.csv">
				<Archive size={28} />
				<span>
					<strong>{i18n.t('reports.assetsCsv')}</strong><small>
						{i18n.t('reports.assetsHelp')}
					</small>
				</span>
				<FileDown size={20} />
			</a>
		</div>
	</div>
</div>

<style>
	.tier {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1rem;
		border-radius: var(--radius-sm);
		background: var(--water-soft);
		margin-top: 1rem;
	}

	.tier-badge {
		flex: none;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.3rem;
		padding: 0.5rem 0.9rem;
		border-radius: 12px;
		background: var(--water);
		color: #fff;
	}

	.scale {
		position: relative;
		height: 12px;
		margin: 1.4rem 0.5rem 1.6rem 0;
		border-radius: 999px;
		background: var(--surface-2);
	}

	.fill {
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--sage), var(--water));
	}

	.tick {
		position: absolute;
		top: -4px;
		width: 2px;
		height: 20px;
		background: var(--ink-2);
	}

	.tick span {
		position: absolute;
		top: 22px;
		transform: translateX(-50%);
		font-size: 0.75rem;
		color: var(--muted);
		white-space: nowrap;
	}

	.tick:last-child span {
		transform: translateX(-90%);
	}

	.export {
		display: flex;
		align-items: center;
		gap: 1rem;
		color: var(--ink);
		text-decoration: none;
		transition: border-color 0.15s;
	}

	.export:hover {
		border-color: var(--water);
		color: var(--ink);
	}

	.export span {
		flex: 1;
		display: grid;
	}

	.export small {
		color: var(--muted);
	}

	.export :global(svg:first-child) {
		color: var(--water);
	}
</style>
