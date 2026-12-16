<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import TractFields from '#lib/components/TractFields.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import { CHARGE_KINDS, PAYMENT_METHODS } from '#lib/domain/ledger.ts';
	import { formatDuration } from '#lib/domain/turns.ts';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import Phone from '@lucide/svelte/icons/phone';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Receipt from '@lucide/svelte/icons/receipt';
	import Sprout from '@lucide/svelte/icons/sprout';
	import Droplets from '@lucide/svelte/icons/droplets';
	import Shovel from '@lucide/svelte/icons/shovel';
	import Wallet from '@lucide/svelte/icons/wallet';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const p = $derived(data.parciante);
	const canWrite = $derived(data.perms.includes('roll.write'));
	const canMoney = $derived(data.perms.includes('money.read'));
	const canMoneyWrite = $derived(data.perms.includes('money.write'));
	const year = $derived(Number(data.today.slice(0, 4)));
	const totals = $derived({
		acres: data.tracts.filter((t) => t.active).reduce((a, t) => a + t.acres, 0),
		shares: data.tracts.filter((t) => t.active).reduce((a, t) => a + t.shares, 0)
	});
</script>

<svelte:head><title>{p.firstName} {p.lastName} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<a class="small" href="/roll">← {i18n.t('nav.roll')}</a>
	<PageHeader
		title="{p.firstName} {p.lastName}"
		subtitle={i18n.t('roll.memberSince', { date: i18n.date(p.createdAt) })}
	>
		{#snippet actions()}
			{#if p.phone}<a class="btn" href="tel:{p.phone}"><Phone size={18} /> {p.phone}</a>{/if}
			{#if canWrite}<a class="btn btn-primary" href="/roll/{p.id}/edit">
					<Pencil size={18} />
					{i18n.t('common.edit')}
				</a>{/if}
		{/snippet}
	</PageHeader>

	<div class="stack">
		{#if data.created}<div class="alert success">{i18n.t('common.saved')}</div>{/if}
		<Flash {form} />
		{#if form && 'receiptId' in form && form.receiptId}
			<div class="alert info">
				<Receipt size={20} /><a href="/receipts/{form.receiptId}" target="_blank" rel="noopener">
					{i18n.t('common.downloadPdf')} — {i18n.t('payment.receipt')}
				</a>
			</div>
		{/if}

		<div class="row">
			<span class="badge {p.active ? 'sage' : ''}">
				{p.active ? i18n.t('common.active') : i18n.t('common.inactive')}
			</span>
			<span class="badge">{p.locale === 'en' ? 'English' : 'Español'}</span>
			<span class="badge {p.smsOptIn ? 'water' : ''}">
				SMS: {p.smsOptIn ? i18n.t('common.yes') : i18n.t('common.no')}
			</span>
			<span class="badge chamisa">{i18n.t('roll.laborUnit', { count: data.laborOwed })}</span>
			{#if canMoney}
				{#if data.balanceCents > 0}<span class="badge adobe">
						{i18n.t('roll.owes', { amount: i18n.money(data.balanceCents) })}
					</span>
				{:else if data.balanceCents < 0}<span class="badge sage">
						{i18n.t('roll.credit', { amount: i18n.money(-data.balanceCents) })}
					</span>
				{:else}<span class="badge sage">{i18n.t('roll.paidUp')}</span>{/if}
			{/if}
		</div>

		<div class="split">
			<div class="stack">
				<section class="card card-flush">
					<div class="card-header">
						<h2><Sprout size={20} /> {i18n.t('roll.tracts')}</h2>
						<span class="small muted">
							{i18n.number(totals.acres)}
							{i18n.t('roll.acres').toLowerCase()} · {i18n.number(totals.shares)}
							{i18n.t('roll.shares').toLowerCase()}
						</span>
					</div>
					{#if data.tracts.length}
						<div class="table-wrap" style="margin-top: 0.8rem">
							<table>
								<thead>
									<tr>
										<th>{i18n.t('turns.tract')}</th>
										<th class="num">{i18n.t('roll.acres')}</th>
										<th class="num">{i18n.t('roll.shares')}</th>
										<th>{i18n.t('roll.waterRight')}</th>
									</tr>
								</thead>
								<tbody>
									{#each data.tracts as t (t.id)}
										<tr class:inactive={!t.active}>
											<td>
												<strong>{t.name}</strong>
												{#if t.headgate}<div class="small muted">{t.headgate}</div>{/if}
												{#if canWrite}
													<details class="disclosure small">
														<summary><Pencil size={14} /> {i18n.t('common.edit')}</summary>
														<form
															method="POST"
															action="?/updateTract"
															use:enhance
															class="tract-edit"
														>
															<input type="hidden" name="tractId" value={t.id} />
															<TractFields values={t} />
															<label class="check" style="margin-top: 0.8rem">
																<input type="checkbox" name="active" checked={t.active} />
																<span>{i18n.t('common.active')}</span>
															</label>
															<input type="hidden" name="hasActive" value="1" />
															<div class="form-actions">
																<button class="btn btn-sm btn-primary" type="submit">
																	{i18n.t('common.save')}
																</button>
															</div>
														</form>
														<ConfirmButton
															action="?/deleteTract"
															message={i18n.t('common.confirmDelete')}
															fields={{ tractId: t.id }}
														>
															{i18n.t('tract.delete')}
														</ConfirmButton>
													</details>
												{/if}
											</td>
											<td class="num">{i18n.number(t.acres)}</td>
											<td class="num">{i18n.number(t.shares)}</td>
											<td class="small">
												<span class="mono">{t.waterRightFile || '—'}</span>
												{#if t.priorityDate}<div class="muted">
														{i18n.t('tract.priority')}: {t.priorityDate}
													</div>{/if}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{:else}
						<p class="muted" style="padding: 1rem 1.25rem 0">{i18n.t('roll.noTracts')}</p>
					{/if}
					{#if canWrite}
						<details
							class="disclosure add"
							open={data.tracts.length === 0 || Boolean(form && 'tractErrors' in form)}
						>
							<summary class="btn btn-sm"><Plus size={16} /> {i18n.t('tract.add')}</summary>
							<form method="POST" action="?/addTract" use:enhance>
								<TractFields
									values={form && 'tractValues' in form && form.tractValues
										? form.tractValues
										: { sortOrder: data.nextOrder, shares: 1 }}
								/>
								<div class="form-actions">
									<button class="btn btn-primary" type="submit">{i18n.t('tract.add')}</button>
								</div>
							</form>
						</details>
					{/if}
				</section>

				<section class="card">
					<div class="card-header">
						<h2><Droplets size={20} /> {i18n.t('roll.upcomingTurns')}</h2>
					</div>
					{#if data.upcomingTurns.length}
						<ul class="list">
							{#each data.upcomingTurns as turn (turn.id)}
								<li>
									<span class="grow">
										<strong>{i18n.dateTime(turn.startsAt)}</strong>
										<span class="muted small">→ {i18n.time(turn.endsAt)}</span>
										<div class="small muted">{turn.tractName} · {turn.scheduleName}</div>
									</span>
									<span class="badge water">{formatDuration(turn.minutes)}</span>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="muted">{i18n.t('roll.noTurns')}</p>
					{/if}
				</section>

				<section class="card">
					<div class="card-header"><h2><Shovel size={20} /> {i18n.t('roll.attendance')}</h2></div>
					{#if data.attendance.length}
						<ul class="list">
							{#each data.attendance as a (a.id)}
								<li>
									<a class="grow" href="/cleaning/{a.eventId}">{a.eventName}</a>
									<span class="small muted">{i18n.date(a.eventDate)}</span>
									<span class="badge sage">{i18n.t('field.provided', { count: a.peones })}</span>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="muted">{i18n.t('roll.noAttendance')}</p>
					{/if}
				</section>
			</div>

			<div class="stack">
				{#if canMoney}
					<section class="card" id="pay">
						<div class="card-header"><h2><Wallet size={20} /> {i18n.t('roll.account')}</h2></div>
						<div class="balance" class:owes={data.balanceCents > 0}>
							<span class="small muted">{i18n.t('roll.balance')}</span>
							<strong>{i18n.money(data.balanceCents)}</strong>
						</div>
						{#if canMoneyWrite}
							<details
								class="disclosure"
								open={Boolean(form && 'paymentErrors' in form) || page.url.hash === '#pay'}
							>
								<summary class="btn btn-primary btn-block">
									<Receipt size={18} />
									{i18n.t('roll.recordPayment')}
								</summary>
								<form method="POST" action="?/recordPayment" use:enhance class="pay">
									<div class="form-grid">
										<label class="field">
											<span>{i18n.t('common.amount')}</span>
											<input
												name="amount"
												inputmode="decimal"
												required
												placeholder="0.00"
												value={data.balanceCents > 0 ? (data.balanceCents / 100).toFixed(2) : ''}
											/>
											{#if form && 'paymentErrors' in form && form.paymentErrors?.amount}<span
													class="error"
												>
													{form.paymentErrors.amount}
												</span>{/if}
										</label>
										<label class="field">
											<span>{i18n.t('common.date')}</span>
											<input name="paidOn" type="date" required value={data.today} />
										</label>
										<label class="field">
											<span>{i18n.t('payment.method')}</span>
											<select name="method">
												{#each PAYMENT_METHODS as m (m)}<option value={m}>
														{i18n.t(`payment.method.${m}` as MessageKey)}
													</option>{/each}
											</select>
										</label>
										<label class="field">
											<span>{i18n.t('payment.reference')}</span>
											<input name="reference" />
										</label>
										<label class="field wide">
											<span>{i18n.t('common.notes')}</span>
											<input name="note" />
										</label>
									</div>
									<div class="form-actions">
										<button class="btn btn-primary" type="submit">
											{i18n.t('roll.recordPayment')}
										</button>
									</div>
								</form>
							</details>
							<details class="disclosure" style="margin-top: 0.6rem">
								<summary class="btn btn-block">
									<Plus size={18} />
									{i18n.t('roll.addCharge')}
								</summary>
								<form method="POST" action="?/addCharge" use:enhance class="pay">
									<div class="form-grid">
										<label class="field wide">
											<span>{i18n.t('common.description')}</span>
											<input name="description" required />
										</label>
										<label class="field">
											<span>{i18n.t('common.amount')}</span>
											<input name="amount" inputmode="decimal" required placeholder="0.00" />
										</label>
										<label class="field">
											<span>{i18n.t('ledger.kind')}</span>
											<select name="kind">
												{#each CHARGE_KINDS as k (k)}<option value={k}>
														{i18n.t(`dues.kind.${k}` as MessageKey)}
													</option>{/each}
											</select>
										</label>
										<label class="field">
											<span>{i18n.t('common.year')}</span>
											<input name="year" type="number" value={year} required />
										</label>
										<label class="field">
											<span>{i18n.t('dues.dueDate')}</span>
											<input name="dueDate" type="date" />
										</label>
									</div>
									<div class="form-actions">
										<button class="btn" type="submit">{i18n.t('roll.addCharge')}</button>
									</div>
								</form>
							</details>
						{/if}
					</section>

					<section class="card card-flush">
						<div class="card-header"><h2>{i18n.t('roll.charges')}</h2></div>
						{#if data.charges.length}
							<div class="table-wrap" style="margin-top: 0.6rem">
								<table>
									<tbody>
										{#each data.charges as c (c.id)}
											<tr class:is-voided={c.voided}>
												<td>
													<div>{c.description}</div>
													<div class="small muted">
														{i18n.t(`dues.kind.${c.kind}` as MessageKey)} · {c.year}
													</div>
												</td>
												<td class="num">{i18n.money(c.amountCents)}</td>
												{#if canMoneyWrite}
													<td class="right">
														{#if !c.voided}<ConfirmButton
																action="?/voidCharge"
																className="btn btn-sm btn-ghost"
																message={i18n.t('common.confirmDelete')}
																fields={{ chargeId: c.id }}
															>
																{i18n.t('common.void')}
															</ConfirmButton>{/if}
													</td>
												{/if}
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{:else}
							<p class="muted" style="padding: 0.8rem 1.25rem">{i18n.t('roll.noCharges')}</p>
						{/if}
					</section>

					<section class="card card-flush">
						<div class="card-header"><h2>{i18n.t('roll.payments')}</h2></div>
						{#if data.payments.length}
							<div class="table-wrap" style="margin-top: 0.6rem">
								<table>
									<tbody>
										{#each data.payments as pay (pay.id)}
											<tr class:is-voided={pay.voided}>
												<td>
													<a class="mono" href="/receipts/{pay.id}" target="_blank" rel="noopener">
														{i18n.t('payment.receiptNo', {
															no: String(pay.receiptNo).padStart(5, '0')
														})}
													</a>
													<div class="small muted">
														{i18n.date(pay.paidOn)} · {i18n.t(
															`payment.method.${pay.method}` as MessageKey
														)}{pay.reference ? ` #${pay.reference}` : ''}
													</div>
												</td>
												<td class="num">{i18n.money(pay.amountCents)}</td>
												{#if canMoneyWrite}
													<td class="right">
														{#if !pay.voided}<ConfirmButton
																action="?/voidPayment"
																className="btn btn-sm btn-ghost"
																message={i18n.t('payment.voidConfirm')}
																fields={{ paymentId: pay.id }}
															>
																{i18n.t('common.void')}
															</ConfirmButton>{/if}
													</td>
												{/if}
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{:else}
							<p class="muted" style="padding: 0.8rem 1.25rem">{i18n.t('roll.noPayments')}</p>
						{/if}
					</section>
				{/if}

				<section class="card">
					<div class="card-header"><h2>{i18n.t('roll.personalLink')}</h2></div>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- SVG generated on the server by the qrcode library from our own URL -->
					<div class="qr" aria-hidden="true">{@html data.qr}</div>
					<p class="small muted">{i18n.t('roll.personalLinkHelp')}</p>
					<a class="btn btn-sm" href={data.memberUrl} target="_blank" rel="noopener">
						<ExternalLink size={16} />
						{i18n.t('common.view')}
					</a>
				</section>

				<section class="card">
					<dl class="dl">
						<dt>{i18n.t('common.phone')}</dt>
						<dd>{p.phone || '—'}</dd>
						<dt>{i18n.t('common.email')}</dt>
						<dd>{p.email || '—'}</dd>
						<dt>{i18n.t('common.address')}</dt>
						<dd>{p.address || '—'}</dd>
						{#if p.notes}<dt>{i18n.t('common.notes')}</dt>
							<dd style="white-space: pre-line">{p.notes}</dd>{/if}
					</dl>
					{#if canWrite}
						<form method="POST" action="?/toggleActive" use:enhance style="margin-top: 1rem">
							<input type="hidden" name="active" value={p.active ? 'false' : 'true'} />
							<button class="btn btn-sm {p.active ? 'btn-danger' : ''}" type="submit">
								{p.active ? i18n.t('roll.deactivate') : i18n.t('roll.reactivate')}
							</button>
						</form>
					{/if}
				</section>
			</div>
		</div>
	</div>
</div>

<style>
	.add {
		padding: 1rem 1.25rem 1.25rem;
	}

	.add > summary {
		display: inline-flex;
	}

	.add form,
	.pay,
	.tract-edit {
		margin-top: 1rem;
	}

	.balance {
		display: grid;
		padding: 0.9rem 1rem;
		border-radius: var(--radius-sm);
		background: var(--sage-soft);
		margin-bottom: 0.9rem;
	}

	.balance.owes {
		background: var(--adobe-soft);
	}

	.balance strong {
		font-family: var(--font-display);
		font-size: 2rem;
	}

	details > summary.btn {
		list-style: none;
	}

	details > summary.btn::-webkit-details-marker {
		display: none;
	}

	.qr {
		width: 160px;
		max-width: 100%;
		background: #fff;
		padding: 6px;
		border-radius: 8px;
		margin-bottom: 0.6rem;
	}

	tr.inactive td {
		opacity: 0.55;
	}
</style>
