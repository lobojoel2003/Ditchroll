<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import { UNIT_MODES } from '#lib/domain/obligations.ts';
	import HandCoins from '@lucide/svelte/icons/hand-coins';
	import Landmark from '@lucide/svelte/icons/landmark';
	import Receipt from '@lucide/svelte/icons/receipt';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const canWrite = $derived(data.perms.includes('money.write'));
	const charged = (kind: string) => data.summary.find((x) => x.kind === kind)?.total ?? 0;
	const totalCharged = $derived(data.summary.reduce((a, x) => a + x.total, 0));
	const totalOutstanding = $derived(data.outstanding.reduce((a, r) => a + r.balanceCents, 0));
</script>

<svelte:head><title>{i18n.t('nav.dues')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.money')}
		title={i18n.t('dues.title')}
		subtitle={i18n.t('dues.rule', {
			rate: i18n.money(data.rule.rate),
			unit: i18n.t(`unit.${data.rule.mode}` as MessageKey),
			base: i18n.money(data.rule.base)
		})}
	>
		{#snippet actions()}
			<form method="GET" class="row">
				<label class="sr-only" for="year">{i18n.t('common.year')}</label>
				<select
					id="year"
					name="year"
					onchange={(e) => e.currentTarget.form?.requestSubmit()}
					style="width: auto"
				>
					{#each [data.year + 1, data.year, data.year - 1, data.year - 2] as y (y)}
						<option value={y} selected={y === data.year}>{y}</option>
					{/each}
				</select>
			</form>
		{/snippet}
	</PageHeader>

	<div class="stack">
		<Flash {form} />
		<div class="grid grid-stats">
			<Stat
				label={`${i18n.t('dues.kind.dues')} ${data.year}`}
				value={i18n.money(charged('dues'))}
				tone="var(--water)"
			/>
			<Stat
				label={i18n.t('dues.kind.assessment')}
				value={i18n.money(charged('assessment'))}
				tone="var(--chamisa)"
			/>
			<Stat
				label={i18n.t('dues.kind.labor_fine')}
				value={i18n.money(charged('labor_fine'))}
				tone="var(--adobe)"
			/>
			<Stat
				label={`${i18n.t('dues.paid')} ${data.year}`}
				value={i18n.money(data.paidCents)}
				tone="var(--sage)"
				hint={`${i18n.t('dues.charged')}: ${i18n.money(totalCharged)}`}
			/>
		</div>

		<div class="split">
			<section class="card card-flush">
				<div class="card-header">
					<h2><Receipt size={20} /> {i18n.t('dues.outstanding')}</h2>
					<span class="badge adobe">{i18n.money(totalOutstanding)}</span>
				</div>
				{#if data.outstanding.length}
					<div class="table-wrap" style="margin-top: 0.8rem">
						<table>
							<thead>
								<tr>
									<th>{i18n.t('roll.parciante')}</th><th class="num">{i18n.t('roll.acres')}</th><th
										class="num"
									>
										{i18n.t('roll.balance')}
									</th><th></th>
								</tr>
							</thead>
							<tbody>
								{#each data.outstanding as r (r.id)}
									<tr>
										<td>
											<a class="cell-link" href="/roll/{r.id}">{r.lastName}, {r.firstName}</a>
											<div class="small muted">{r.phone}</div>
										</td>
										<td class="num">{i18n.number(r.acres)}</td>
										<td class="num"><strong>{i18n.money(r.balanceCents)}</strong></td>
										<td class="right">
											{#if canWrite}<a class="btn btn-sm" href="/roll/{r.id}#pay">
													{i18n.t('roll.recordPayment')}
												</a>{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<Empty message={i18n.t('dues.noOutstanding')}>
						{#snippet icon()}<CircleCheck size={40} />{/snippet}
					</Empty>
				{/if}
			</section>

			{#if canWrite}
				<div class="stack">
					<section class="card">
						<div class="card-header">
							<h2><HandCoins size={20} /> {i18n.t('dues.generate')}</h2>
						</div>
						<p class="small muted">{i18n.t('dues.generateHelp', { year: data.year })}</p>
						<form method="POST" action="?/bill" use:enhance>
							<div class="form-grid">
								<label class="field">
									<span>{i18n.t('common.year')}</span><input
										name="year"
										type="number"
										value={data.year}
										required
									/>
								</label>
								<label class="field">
									<span>{i18n.t('dues.dueDate')}</span><input
										name="dueDate"
										type="date"
										value={`${data.year}-04-30`}
									/>
								</label>
							</div>
							<div class="form-actions">
								<button class="btn btn-primary" type="submit">{i18n.t('dues.generate')}</button>
							</div>
						</form>
					</section>
					<section class="card">
						<div class="card-header">
							<h2><Landmark size={20} /> {i18n.t('dues.assessment')}</h2>
						</div>
						<p class="small muted">{i18n.t('dues.assessmentHelp')}</p>
						<form method="POST" action="?/assess" use:enhance>
							<div class="form-grid">
								<label class="field wide">
									<span>{i18n.t('common.description')}</span><input name="description" required />
								</label>
								<label class="field">
									<span>{i18n.t('dues.ratePer')}</span><input
										name="rate"
										inputmode="decimal"
										placeholder="0.00"
										required
									/>
								</label>
								<label class="field">
									<span>{i18n.t('dues.unit')}</span>
									<select name="mode">
										{#each UNIT_MODES as m (m)}<option value={m}>
												{i18n.t(`unit.${m}` as MessageKey)}
											</option>{/each}
									</select>
								</label>
								<label class="field">
									<span>{i18n.t('common.year')}</span><input
										name="year"
										type="number"
										value={data.year}
										required
									/>
								</label>
								<label class="field">
									<span>{i18n.t('dues.dueDate')}</span><input name="dueDate" type="date" />
								</label>
							</div>
							<div class="form-actions">
								<button class="btn" type="submit">{i18n.t('common.create')}</button>
							</div>
						</form>
					</section>
				</div>
			{/if}
		</div>
	</div>
</div>
