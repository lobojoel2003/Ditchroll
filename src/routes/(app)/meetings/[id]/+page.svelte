<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import Deadline from '#lib/components/Deadline.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import VoteGrid from '#lib/components/VoteGrid.svelte';
	import { MEETING_KINDS } from '#lib/domain/ledger.ts';
	import { motionResult, voteTally } from '#lib/domain/compliance.ts';
	import FileText from '@lucide/svelte/icons/file-text';
	import Plus from '@lucide/svelte/icons/plus';
	import Check from '@lucide/svelte/icons/check';
	import Pencil from '@lucide/svelte/icons/pencil';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(data.meeting);
	const canWrite = $derived(data.perms.includes('meetings.write'));
	const voting = $derived(data.officers.filter((o) => o.title !== 'mayordomo' && o.active));
	const defaultVotes = $derived(
		Object.fromEntries(
			voting.map((o) => [String(o.id), m.presentOfficerIds.includes(o.id) ? 'yes' : 'absent'])
		)
	);
	const name = (id: number | null) => data.officers.find((o) => o.id === id)?.name ?? '—';
	const resultTone: Record<string, string> = { carried: 'sage', failed: 'danger', no_vote: '' };
	const statusTone: Record<string, string> = {
		scheduled: 'water',
		draft: 'chamisa',
		approved: 'sage'
	};
</script>

<svelte:head>
	<title>{i18n.t(`meetings.kind.${m.kind}` as MessageKey)} {m.heldOn} · Ditchroll</title>
</svelte:head>

<div class="page">
	<a class="small" href="/meetings">← {i18n.t('nav.meetings')}</a>
	<PageHeader
		title={i18n.t(`meetings.kind.${m.kind}` as MessageKey)}
		subtitle={`${i18n.date(m.heldOn, { dateStyle: 'full' })} · ${m.startTime}${m.location ? ` · ${m.location}` : ''}`}
	>
		{#snippet actions()}
			<span class="badge {statusTone[m.status]}">
				{i18n.t(`meetings.status.${m.status}` as MessageKey)}
			</span>
			{#if data.draftState && !m.approvedOn}<Deadline
					due={data.draftDue}
					today={data.today}
					state={data.draftState}
				/>{/if}
			<a class="btn" href="/meetings/{m.id}/minutes.pdf" target="_blank" rel="noopener">
				<FileText size={18} />
				{i18n.t('meetings.pdf')}
			</a>
			{#if canWrite && m.status !== 'approved'}
				{#if !m.draftReadyOn}
					<form method="POST" action="?/draftReady" use:enhance>
						<button class="btn" type="submit">{i18n.t('meetings.markDraft')}</button>
					</form>
				{/if}
				<form method="POST" action="?/approve" use:enhance>
					<button class="btn btn-primary" type="submit">
						<Check size={18} />
						{i18n.t('meetings.approve')}
					</button>
				</form>
			{/if}
		{/snippet}
	</PageHeader>

	<div class="stack">
		<Flash {form} />
		{#if !m.approvedOn}
			<div class="alert info small">
				{i18n.t('meetings.draftDue', { date: i18n.date(data.draftDue) })}
				{#if m.draftReadyOn}
					· {i18n.t('meetings.draftReady', { date: i18n.date(m.draftReadyOn) })}{/if}
			</div>
		{:else}
			<div class="alert success small">
				{i18n.t('meetings.approvedOn', { date: i18n.date(m.approvedOn) })}
			</div>
		{/if}

		<div class="split">
			<form method="POST" action="?/save" use:enhance class="card stack" id="meeting-form">
				<fieldset disabled={!canWrite} class="plain">
					<div class="form-grid">
						<label class="field">
							<span>{i18n.t('meetings.kind')}</span>
							<select name="kind">
								{#each MEETING_KINDS as k (k)}<option value={k} selected={m.kind === k}>
										{i18n.t(`meetings.kind.${k}` as MessageKey)}
									</option>{/each}
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('common.date')}</span><input
								name="heldOn"
								type="date"
								value={m.heldOn}
								required
							/>
						</label>
						<label class="field">
							<span>{i18n.t('meetings.startTime')}</span><input
								name="startTime"
								type="time"
								value={m.startTime}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('common.location')}</span><input name="location" value={m.location} />
						</label>
						<label class="field wide">
							<span>{i18n.t('meetings.agenda')}</span><textarea
								name="agenda"
								rows="4"
								placeholder={i18n.t('meetings.agendaPlaceholder')}>{m.agenda}</textarea
							>
						</label>
					</div>
					<div class="field" style="margin-top: 1rem">
						<span class="label-text">{i18n.t('meetings.present')}</span>
						{#if data.officers.length}
							<div class="row">
								{#each data.officers as o (o.id)}
									<label class="check chip">
										<input
											type="checkbox"
											name="present"
											value={o.id}
											checked={m.presentOfficerIds.includes(o.id)}
										/>
										<span>
											{o.name}
											<small class="muted">{i18n.t(`office.${o.title}` as MessageKey)}</small>
										</span>
									</label>
								{/each}
							</div>
						{:else}
							<p class="small muted">
								{i18n.t('meetings.noOfficers')} <a href="/settings">{i18n.t('nav.settings')}</a>
							</p>
						{/if}
					</div>
					<label class="field" style="margin-top: 1rem">
						<span>{i18n.t('meetings.publicAttendees')}</span><textarea
							name="publicAttendees"
							rows="2">{m.publicAttendees}</textarea
						>
					</label>
					<label class="field" style="margin-top: 1rem">
						<span>{i18n.t('meetings.minutes')}</span><textarea
							name="minutes"
							rows="12"
							placeholder={i18n.t('meetings.minutesPlaceholder')}>{m.minutes}</textarea
						>
					</label>
				</fieldset>
				{#if canWrite}<div>
						<button class="btn btn-primary" type="submit">{i18n.t('common.save')}</button>
					</div>{/if}
			</form>

			<div class="stack">
				<section class="card">
					<div class="card-header"><h2>{i18n.t('meetings.motions')}</h2></div>
					{#if data.motions.length}
						<ol class="motions">
							{#each data.motions as mo (mo.id)}
								{@const result = motionResult(mo.votes)}
								{@const tally = voteTally(mo.votes)}
								<li>
									<p class="strong">{mo.text}</p>
									<p class="small muted">
										{i18n.t('meetings.movedBy')}: {name(mo.movedBy)} · {i18n.t(
											'meetings.secondedBy'
										)}: {name(mo.secondedBy)}
									</p>
									<div class="row small">
										<span class="badge {resultTone[result]}">
											{i18n.t(`meetings.result.${result}` as MessageKey)}
										</span>
										<span>
											{i18n.t('meetings.vote.yes')}
											{tally.yes} · {i18n.t('meetings.vote.no')}
											{tally.no} · {i18n.t('meetings.vote.abstain')}
											{tally.abstain}
										</span>
									</div>
									{#if canWrite}
										<details class="disclosure small" style="margin-top: 0.5rem">
											<summary><Pencil size={14} /> {i18n.t('common.edit')}</summary>
											<form
												method="POST"
												action="?/updateMotion"
												use:enhance
												class="stack"
												style="margin-top: 0.6rem"
											>
												<input type="hidden" name="motionId" value={mo.id} />
												<label class="field">
													<span>{i18n.t('meetings.motionText')}</span><textarea name="text" rows="2"
														>{mo.text}</textarea
													>
												</label>
												<div class="form-grid">
													<label class="field">
														<span>{i18n.t('meetings.movedBy')}</span><select name="movedBy">
															<option value="">—</option>{#each voting as o (o.id)}<option
																	value={o.id}
																	selected={mo.movedBy === o.id}
																>
																	{o.name}
																</option>{/each}
														</select>
													</label>
													<label class="field">
														<span>{i18n.t('meetings.secondedBy')}</span><select name="secondedBy">
															<option value="">—</option>{#each voting as o (o.id)}<option
																	value={o.id}
																	selected={mo.secondedBy === o.id}
																>
																	{o.name}
																</option>{/each}
														</select>
													</label>
												</div>
												<VoteGrid officers={voting} votes={mo.votes} />
												<div class="row">
													<button class="btn btn-sm btn-primary" type="submit">
														{i18n.t('common.save')}
													</button>
												</div>
											</form>
											<ConfirmButton
												action="?/deleteMotion"
												message={i18n.t('common.confirmDelete')}
												fields={{ motionId: mo.id }}
											>
												{i18n.t('meetings.deleteMotion')}
											</ConfirmButton>
										</details>
									{/if}
								</li>
							{/each}
						</ol>
					{:else}
						<p class="muted small">—</p>
					{/if}
				</section>

				{#if canWrite}
					<section class="card">
						<div class="card-header">
							<h2><Plus size={20} /> {i18n.t('meetings.addMotion')}</h2>
						</div>
						{#if voting.length === 0}
							<p class="small muted">{i18n.t('meetings.noOfficers')}</p>
						{/if}
						<form method="POST" action="?/addMotion" use:enhance class="stack">
							<label class="field">
								<span>{i18n.t('meetings.motionText')}</span><textarea name="text" rows="3" required
								></textarea>
							</label>
							<div class="form-grid">
								<label class="field">
									<span>{i18n.t('meetings.movedBy')}</span><select name="movedBy">
										<option value="">—</option>{#each voting as o (o.id)}<option value={o.id}>
												{o.name}
											</option>{/each}
									</select>
								</label>
								<label class="field">
									<span>{i18n.t('meetings.secondedBy')}</span><select name="secondedBy">
										<option value="">—</option>{#each voting as o (o.id)}<option value={o.id}>
												{o.name}
											</option>{/each}
									</select>
								</label>
							</div>
							<VoteGrid officers={voting} votes={defaultVotes} />
							<div>
								<button class="btn btn-primary" type="submit">
									{i18n.t('meetings.addMotion')}
								</button>
							</div>
						</form>
					</section>
					<div>
						<ConfirmButton action="?/delete" message={i18n.t('common.confirmDelete')}>
							{i18n.t('common.delete')}
						</ConfirmButton>
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	fieldset.plain {
		border: 0;
		padding: 0;
		margin: 0;
		min-width: 0;
	}

	.chip {
		padding: 0.4rem 0.7rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		align-items: center;
	}

	.chip span {
		display: inline;
	}

	.motions {
		margin: 0;
		padding-left: 1.2rem;
		display: grid;
		gap: 1rem;
	}

	.motions p {
		margin: 0 0 0.25rem;
	}
</style>
