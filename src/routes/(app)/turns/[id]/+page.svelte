<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import ScheduleFields from '#lib/components/ScheduleFields.svelte';
	import { formatDuration } from '#lib/domain/turns.ts';
	import { smsHref, turnReminderText } from '#lib/domain/messages.ts';
	import Send from '@lucide/svelte/icons/send';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import Check from '@lucide/svelte/icons/check';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const sch = $derived(data.schedule);
	const canWrite = $derived(data.perms.includes('turns.write'));
	const canSms = $derived(data.perms.includes('sms.send'));
	const now = $derived(Date.parse(data.now));

	const cycles = $derived(
		Array.from(new Set(data.turns.map((t) => t.cycle))).map((c) => ({
			cycle: c,
			turns: data.turns.filter((t) => t.cycle === c)
		}))
	);
	const palette = ['#17697a', '#2f8a9c', '#4aa3b3', '#1d5d6b', '#3c7f73', '#5f9ea0'];
	const statusTone: Record<string, string> = {
		scheduled: '',
		open: 'water',
		done: 'sage',
		skipped: 'adobe'
	};
	const reminder = (t: (typeof data.turns)[number]) =>
		turnReminderText(
			{ name: data.acequiaName, timezone: i18n.tz },
			t.locale === 'en' ? 'en' : 'es',
			t
		);
</script>

<svelte:head><title>{sch.name} · {i18n.t('nav.turns')}</title></svelte:head>

<div class="page">
	<a class="small" href="/turns">← {i18n.t('nav.turns')}</a>
	<PageHeader
		title={sch.name}
		subtitle={`${i18n.dateTime(sch.startsAt)} · ${i18n.t('turns.summary', { available: formatDuration(data.availableMinutes), cycle: formatDuration(data.cycleMinutes) })}`}
	>
		{#snippet actions()}
			<span
				class="badge {sch.status === 'published'
					? 'water'
					: sch.status === 'draft'
						? 'chamisa'
						: ''}"
			>
				{i18n.t(`turns.status.${sch.status}` as MessageKey)}
			</span>
			{#if canWrite}
				{#if sch.status !== 'published'}
					<form method="POST" action="?/status" use:enhance>
						<input type="hidden" name="status" value="published" /><button
							class="btn btn-primary"
							type="submit"
						>
							<Check size={18} />
							{i18n.t('turns.publish')}
						</button>
					</form>
				{:else}
					<form method="POST" action="?/status" use:enhance>
						<input type="hidden" name="status" value="draft" /><button class="btn" type="submit">
							{i18n.t('turns.unpublish')}
						</button>
					</form>
				{/if}
				{#if sch.status !== 'archived'}
					<form method="POST" action="?/status" use:enhance>
						<input type="hidden" name="status" value="archived" /><button
							class="btn btn-ghost"
							type="submit"
						>
							{i18n.t('turns.archive')}
						</button>
					</form>
				{/if}
			{/if}
		{/snippet}
	</PageHeader>

	<div class="stack">
		<Flash {form} />
		{#if sch.supplyPercent < 100}
			<div class="alert warning">{i18n.t('turns.drySummary', { pct: sch.supplyPercent })}</div>
		{/if}
		{#if sch.notes}<p class="muted">{sch.notes}</p>{/if}

		{#each cycles as c (c.cycle)}
			<section class="card card-flush">
				<div class="card-header">
					<h2>{i18n.t('turns.cycle', { n: c.cycle })}</h2>
					<span class="small muted">
						{i18n.dateTime(c.turns[0]?.startsAt)} → {i18n.dateTime(c.turns.at(-1)?.endsAt)}
					</span>
				</div>
				<div
					class="timeline"
					role="img"
					aria-label={i18n.t('turns.summary', {
						available: formatDuration(data.availableMinutes),
						cycle: formatDuration(data.cycleMinutes)
					})}
				>
					{#each c.turns as t, n (t.id)}
						<span
							class="seg"
							style="flex: {t.minutes}; background: {palette[n % palette.length]}"
							title="{t.firstName} {t.lastName} · {t.tractName} · {formatDuration(t.minutes)}"
						></span>
					{/each}
					{#if data.availableMinutes < data.cycleMinutes}
						<span
							class="seg dry"
							style="flex: {data.cycleMinutes - data.availableMinutes}"
							title={i18n.t('turns.dryGap')}
						></span>
					{/if}
				</div>
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th class="num">{i18n.t('turns.seq')}</th>
								<th>{i18n.t('roll.parciante')}</th>
								<th>{i18n.t('turns.opens')}</th>
								<th>{i18n.t('turns.closes')}</th>
								<th class="num">{i18n.t('turns.duration')}</th>
								<th>{i18n.t('common.status')}</th>
								<th class="no-print">{i18n.t('common.actions')}</th>
							</tr>
						</thead>
						<tbody>
							{#each c.turns as t (t.id)}
								{@const current =
									Date.parse(String(t.startsAt)) <= now && now < Date.parse(String(t.endsAt))}
								<tr class:is-current={current}>
									<td class="num">{t.seq}</td>
									<td>
										<a class="cell-link" href="/roll/{t.parcianteId}">{t.firstName} {t.lastName}</a>
										<div class="small muted">
											{t.tractName}{t.headgate ? ` · ${t.headgate}` : ''}
										</div>
									</td>
									<td class="nowrap">{i18n.dateTime(t.startsAt)}</td>
									<td class="nowrap">{i18n.time(t.endsAt)}</td>
									<td class="num">{formatDuration(t.minutes)}</td>
									<td>
										{#if canWrite}
											<form method="POST" action="?/turnStatus" use:enhance class="no-print">
												<input type="hidden" name="turnId" value={t.id} />
												<select
													name="status"
													aria-label={i18n.t('common.status')}
													onchange={(e) => e.currentTarget.form?.requestSubmit()}
													class="status-select {statusTone[t.status]}"
												>
													{#each ['scheduled', 'open', 'done', 'skipped'] as st (st)}
														<option value={st} selected={t.status === st}>
															{i18n.t(`turns.turn.${st}` as MessageKey)}
														</option>
													{/each}
												</select>
											</form>
										{:else}
											<span class="badge {statusTone[t.status]}">
												{i18n.t(`turns.turn.${t.status}` as MessageKey)}
											</span>
										{/if}
										{#if t.notifiedAt}<div class="small muted">
												{i18n.t('turns.notified')}
												{i18n.time(t.notifiedAt)}
											</div>{/if}
									</td>
									<td class="no-print">
										<div class="row">
											{#if t.phone}
												<a
													class="icon-btn"
													href={smsHref(t.phone, reminder(t))}
													title={i18n.t('field.text')}
													aria-label={i18n.t('field.text')}
												>
													<MessageCircle size={18} />
												</a>
												{#if canSms && data.smsDelivers && t.smsOptIn}
													<form method="POST" action="?/notify" use:enhance>
														<input type="hidden" name="turnId" value={t.id} />
														<button
															class="icon-btn"
															type="submit"
															title={i18n.t('turns.notify')}
															aria-label={i18n.t('turns.notify')}
														>
															<Send size={18} />
														</button>
													</form>
												{/if}
											{/if}
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</section>
		{/each}

		{#if canWrite}
			<section class="card no-print">
				<details class="disclosure">
					<summary><RefreshCw size={18} /> {i18n.t('turns.regenerate')}</summary>
					<p class="small muted" style="margin-top: 0.6rem">{i18n.t('turns.regenerateHelp')}</p>
					<form method="POST" action="?/update" use:enhance>
						<ScheduleFields
							values={form && 'values' in form && form.values ? form.values : data.formValues}
							errors={form && 'errors' in form && form.errors ? form.errors : {}}
						/>
						<div class="form-actions">
							<button class="btn btn-primary" type="submit">{i18n.t('turns.regenerate')}</button>
						</div>
					</form>
				</details>
				<hr />
				<ConfirmButton action="?/delete" message={i18n.t('common.confirmDelete')}>
					{i18n.t('turns.deleteSchedule')}
				</ConfirmButton>
			</section>
		{/if}
	</div>
</div>

<style>
	.timeline {
		display: flex;
		height: 18px;
		margin: 0.9rem 1.25rem 1rem;
		border-radius: 999px;
		overflow: hidden;
		gap: 2px;
		background: var(--surface-2);
	}

	.seg {
		min-width: 2px;
	}

	.seg.dry {
		background: repeating-linear-gradient(
			-45deg,
			var(--adobe-soft),
			var(--adobe-soft) 6px,
			color-mix(in srgb, var(--adobe) 30%, transparent) 6px,
			color-mix(in srgb, var(--adobe) 30%, transparent) 12px
		);
	}

	.status-select {
		min-height: 2rem !important;
		padding: 0.2rem 0.5rem !important;
		width: auto !important;
		font-size: 0.85rem;
		border-radius: 999px !important;
	}

	.status-select.water {
		background: var(--water-soft);
	}

	.status-select.sage {
		background: var(--sage-soft);
	}

	.status-select.adobe {
		background: var(--adobe-soft);
	}
</style>
