<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import ScheduleFields from '#lib/components/ScheduleFields.svelte';
	import { availableMinutes, formatDuration } from '#lib/domain/turns.ts';
	import Droplets from '@lucide/svelte/icons/droplets';
	import Plus from '@lucide/svelte/icons/plus';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const canWrite = $derived(data.perms.includes('turns.write'));
	const tone = (status: string) =>
		status === 'published' ? 'water' : status === 'draft' ? 'chamisa' : '';
</script>

<svelte:head><title>{i18n.t('nav.turns')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.water')}
		title={i18n.t('turns.title')}
		subtitle={i18n.t('turns.subtitle')}
	/>

	<div class="split">
		<section class="card card-flush">
			<div class="card-header"><h2><Droplets size={20} /> {i18n.t('turns.schedules')}</h2></div>
			{#if data.schedules.length}
				<div class="table-wrap" style="margin-top: 0.8rem">
					<table>
						<thead>
							<tr>
								<th>{i18n.t('turns.schedule')}</th>
								<th>{i18n.t('turns.startsAt')}</th>
								<th class="num">{i18n.t('turns.supply')}</th>
								<th>{i18n.t('common.status')}</th>
							</tr>
						</thead>
						<tbody>
							{#each data.schedules as sch (sch.id)}
								<tr>
									<td>
										<a class="cell-link" href="/turns/{sch.id}">{sch.name}</a>
										<div class="small muted">
											{i18n.t('turns.summary', {
												available: formatDuration(
													availableMinutes(sch.cycleHours, sch.supplyPercent)
												),
												cycle: formatDuration(Math.round(sch.cycleHours * 60))
											})} × {sch.cycles}
										</div>
									</td>
									<td class="nowrap">{i18n.dateTime(sch.startsAt)}</td>
									<td class="num">
										<span class="badge {sch.supplyPercent < 100 ? 'adobe' : 'sage'}">
											{sch.supplyPercent}%
										</span>
									</td>
									<td>
										<span class="badge {tone(sch.status)}">
											{i18n.t(`turns.status.${sch.status}` as MessageKey)}
										</span>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<Empty message={i18n.t('turns.empty')}>
					{#snippet icon()}<Droplets size={40} />{/snippet}
				</Empty>
			{/if}
		</section>

		{#if canWrite}
			<section class="card">
				<div class="card-header"><h2><Plus size={20} /> {i18n.t('turns.new')}</h2></div>
				{#if data.totals.acres + data.totals.shares === 0}
					<div class="alert warning">{i18n.t('turns.noTracts')}</div>
				{:else}
					<form method="POST" action="?/create" use:enhance>
						<ScheduleFields
							values={form?.values ?? { startDate: data.today }}
							errors={form?.errors ?? {}}
						/>
						<div class="form-actions">
							<button class="btn btn-primary" type="submit">{i18n.t('turns.generate')}</button>
						</div>
					</form>
				{/if}
			</section>
		{/if}
	</div>
</div>
