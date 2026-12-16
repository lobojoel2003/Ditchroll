<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Deadline from '#lib/components/Deadline.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import { RECORDS_STATUSES } from '#lib/domain/ledger.ts';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Plus from '@lucide/svelte/icons/plus';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const canWrite = $derived(data.perms.includes('records.write'));
	const v = $derived((form && 'values' in form ? form.values : {}) as Record<string, string>);
	const e = $derived((form && 'errors' in form ? form.errors : {}) as Record<string, string>);
	const open = $derived(data.requests.filter((r) => !r.closed));
	const closed = $derived(data.requests.filter((r) => r.closed));
	const tone: Record<string, string> = {
		received: 'chamisa',
		acknowledged: 'water',
		fulfilled: 'sage',
		partially_fulfilled: 'sage',
		denied: 'adobe',
		withdrawn: ''
	};
</script>

<svelte:head><title>{i18n.t('nav.records')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.governance')}
		title={i18n.t('records.title')}
		subtitle={i18n.t('records.subtitle')}
	/>
	<div class="stack">
		<Flash {form} />
		<div class="split">
			<div class="stack">
				{#each open as r (r.id)}
					<section class="card">
						<div class="row between">
							<div>
								<h2 style="margin: 0">{r.requesterName}</h2>
								<div class="small muted">
									{r.contact} · {i18n.t('records.receivedOn')}
									{i18n.date(r.receivedOn)}
								</div>
							</div>
							<span class="badge {tone[r.status]}">
								{i18n.t(`records.status.${r.status}` as MessageKey)}
							</span>
						</div>
						<p style="margin-top: 0.7rem; white-space: pre-line">{r.description}</p>
						<dl class="dl">
							<dt>{i18n.t('records.acknowledgeBy')}</dt>
							<dd class="row">
								{i18n.date(r.ackDue)}
								<Deadline
									due={r.ackDue}
									today={data.today}
									state={r.ackState}
								/>{#if r.acknowledgedOn}<span class="small muted">
										{i18n.t('records.acknowledgedOn', { date: i18n.date(r.acknowledgedOn) })}
									</span>{/if}
							</dd>
							<dt>{i18n.t('records.decideBy')}</dt>
							<dd class="row">
								{i18n.date(r.decideDue)}
								<Deadline due={r.decideDue} today={data.today} state={r.decideState} />
							</dd>
						</dl>
						{#if canWrite}
							<div class="row" style="margin-top: 1rem">
								{#if !r.acknowledgedOn}
									<form method="POST" action="?/acknowledge" use:enhance>
										<input type="hidden" name="id" value={r.id} /><button
											class="btn btn-sm btn-primary"
											type="submit"
										>
											{i18n.t('records.acknowledge')}
										</button>
									</form>
								{/if}
								<details class="disclosure" style="flex: 1 1 100%">
									<summary class="small">{i18n.t('records.close')}</summary>
									<form
										method="POST"
										action="?/close"
										use:enhance
										class="stack"
										style="margin-top: 0.6rem"
									>
										<input type="hidden" name="id" value={r.id} />
										<div class="form-grid">
											<label class="field">
												<span>{i18n.t('common.status')}</span>
												<select name="status">
													{#each RECORDS_STATUSES.filter((x) => x !== 'received' && x !== 'acknowledged') as st (st)}<option
															value={st}
														>
															{i18n.t(`records.status.${st}` as MessageKey)}
														</option>{/each}
												</select>
											</label>
											<label class="field">
												<span>{i18n.t('common.date')}</span><input
													type="date"
													name="date"
													value={data.today}
												/>
											</label>
										</div>
										<label class="field">
											<span>{i18n.t('records.response')}</span><textarea
												name="responseNotes"
												rows="2">{r.responseNotes}</textarea
											>
										</label>
										<div>
											<button class="btn btn-sm" type="submit">{i18n.t('records.close')}</button>
										</div>
									</form>
								</details>
							</div>
						{/if}
					</section>
				{/each}

				<section class="card card-flush">
					<div class="card-header"><h2><ScrollText size={20} /> {i18n.t('common.closed')}</h2></div>
					{#if closed.length}
						<div class="table-wrap" style="margin-top: 0.8rem">
							<table>
								<thead>
									<tr>
										<th>{i18n.t('records.requester')}</th><th>
											{i18n.t('records.receivedOn')}
										</th><th>{i18n.t('common.status')}</th><th></th>
									</tr>
								</thead>
								<tbody>
									{#each closed as r (r.id)}
										<tr>
											<td>
												<strong>{r.requesterName}</strong>
												<div class="small muted">{r.description}</div>
												{#if r.responseNotes}<div class="small">{r.responseNotes}</div>{/if}
											</td>
											<td class="nowrap">{i18n.date(r.receivedOn)}</td>
											<td>
												<span class="badge {tone[r.status]}">
													{i18n.t(`records.status.${r.status}` as MessageKey)}
												</span>{#if r.closedOn}<div class="small muted">
														{i18n.t('records.closedOn', { date: i18n.date(r.closedOn) })}
													</div>{/if}
											</td>
											<td>
												{#if canWrite}<ConfirmButton
														action="?/delete"
														className="btn btn-sm btn-ghost"
														message={i18n.t('common.confirmDelete')}
														fields={{ id: r.id }}
													>
														{i18n.t('common.delete')}
													</ConfirmButton>{/if}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{:else if open.length === 0}
						<Empty message={i18n.t('records.empty')}>
							{#snippet icon()}<ScrollText size={40} />{/snippet}
						</Empty>
					{:else}
						<p class="muted small" style="padding: 0 1.25rem 1rem">—</p>
					{/if}
				</section>
			</div>

			{#if canWrite}
				<section class="card">
					<div class="card-header"><h2><Plus size={20} /> {i18n.t('records.new')}</h2></div>
					<form method="POST" action="?/create" use:enhance class="stack">
						<label class="field">
							<span>{i18n.t('records.requester')}</span><input
								name="requesterName"
								required
								value={v.requesterName ?? ''}
							/>{#if e.requesterName}<span class="error">{e.requesterName}</span>{/if}
						</label>
						<label class="field">
							<span>{i18n.t('records.contact')}</span><input
								name="contact"
								value={v.contact ?? ''}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('records.receivedOn')}</span><input
								name="receivedOn"
								type="date"
								required
								value={v.receivedOn ?? data.today}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('records.request')}</span><textarea name="description" rows="4" required
								>{v.description ?? ''}</textarea
							>{#if e.description}<span class="error">{e.description}</span>{/if}
						</label>
						<div>
							<button class="btn btn-primary" type="submit">{i18n.t('common.save')}</button>
						</div>
					</form>
				</section>
			{/if}
		</div>
	</div>
</div>
