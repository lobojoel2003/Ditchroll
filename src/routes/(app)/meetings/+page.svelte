<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Deadline from '#lib/components/Deadline.svelte';
	import { MEETING_KINDS } from '#lib/domain/ledger.ts';
	import Gavel from '@lucide/svelte/icons/gavel';
	import Plus from '@lucide/svelte/icons/plus';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const canWrite = $derived(data.perms.includes('meetings.write'));
	const v: Record<string, string> = $derived(form?.values ?? {});
	const tone: Record<string, string> = { scheduled: 'water', draft: 'chamisa', approved: 'sage' };
</script>

<svelte:head><title>{i18n.t('nav.meetings')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.governance')}
		title={i18n.t('meetings.title')}
		subtitle={i18n.t('meetings.subtitle')}
	/>
	<div class="split">
		<section class="card card-flush">
			<div class="card-header"><h2><Gavel size={20} /> {i18n.t('nav.meetings')}</h2></div>
			{#if data.meetings.length}
				<div class="table-wrap" style="margin-top: 0.8rem">
					<table>
						<thead>
							<tr>
								<th>{i18n.t('common.date')}</th><th>{i18n.t('meetings.kind')}</th><th>
									{i18n.t('common.status')}
								</th><th>{i18n.t('meetings.minutes')}</th>
							</tr>
						</thead>
						<tbody>
							{#each data.meetings as m (m.id)}
								<tr>
									<td class="nowrap">
										<a class="cell-link" href="/meetings/{m.id}">{i18n.date(m.heldOn)}</a>
										<div class="small muted">{m.startTime}</div>
									</td>
									<td>
										{i18n.t(`meetings.kind.${m.kind}` as MessageKey)}
										<div class="small muted">{m.location}</div>
									</td>
									<td>
										<span class="badge {tone[m.status]}">
											{i18n.t(`meetings.status.${m.status}` as MessageKey)}
										</span>
									</td>
									<td>
										{#if m.approvedOn}<span class="small muted">
												{i18n.t('meetings.approvedOn', { date: i18n.date(m.approvedOn) })}
											</span>
										{:else if m.draftState}<Deadline
												due={m.draftDue}
												today={data.today}
												state={m.draftState}
											/>
										{:else}<span class="small muted">—</span>{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<Empty message={i18n.t('meetings.empty')}>
					{#snippet icon()}<Gavel size={40} />{/snippet}
				</Empty>
			{/if}
		</section>
		{#if canWrite}
			<section class="card">
				<div class="card-header"><h2><Plus size={20} /> {i18n.t('meetings.new')}</h2></div>
				<form method="POST" action="?/create" use:enhance>
					<div class="form-grid">
						<label class="field wide">
							<span>{i18n.t('meetings.kind')}</span>
							<select name="kind">
								{#each MEETING_KINDS as k (k)}<option value={k} selected={v.kind === k}>
										{i18n.t(`meetings.kind.${k}` as MessageKey)}
									</option>{/each}
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('common.date')}</span><input
								name="heldOn"
								type="date"
								required
								value={v.heldOn ?? data.today}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('meetings.startTime')}</span><input
								name="startTime"
								type="time"
								value={v.startTime ?? '18:00'}
							/>
						</label>
						<label class="field wide">
							<span>{i18n.t('common.location')}</span><input
								name="location"
								value={v.location ?? ''}
							/>
						</label>
						<label class="field wide">
							<span>{i18n.t('meetings.agenda')}</span><textarea
								name="agenda"
								rows="4"
								placeholder={i18n.t('meetings.agendaPlaceholder')}>{v.agenda ?? ''}</textarea
							>
						</label>
					</div>
					<div class="form-actions">
						<button class="btn btn-primary" type="submit">{i18n.t('common.create')}</button>
					</div>
				</form>
			</section>
		{/if}
	</div>
</div>
