<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import Deadline from '#lib/components/Deadline.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import { formatDuration } from '#lib/domain/turns.ts';
	import Users from '@lucide/svelte/icons/users';
	import Sprout from '@lucide/svelte/icons/sprout';
	import Wallet from '@lucide/svelte/icons/wallet';
	import Coins from '@lucide/svelte/icons/coins';
	import Droplets from '@lucide/svelte/icons/droplets';
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import Shovel from '@lucide/svelte/icons/shovel';
	import Receipt from '@lucide/svelte/icons/receipt';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();

	const progress = $derived(
		data.current
			? Math.min(
					100,
					Math.max(
						0,
						((Date.parse(data.now) - +new Date(data.current.startsAt)) /
							(+new Date(data.current.endsAt) - +new Date(data.current.startsAt))) *
							100
					)
				)
			: 0
	);

	const deadlineLabel = (d: (typeof data.deadlines)[number]) => {
		const key: Record<typeof d.kind, MessageKey> = {
			minutes: 'dash.minutesDue',
			ipraAck: 'dash.ipraAck',
			ipraDecide: 'dash.ipraDecide'
		};
		return i18n.t(key[d.kind], {
			meeting: d.kind === 'minutes' ? i18n.date(d.label) : d.label,
			name: d.label
		});
	};
</script>

<svelte:head><title>{i18n.t('dash.title')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={data.acequiaName}
		title={i18n.t('dash.welcome', { name: data.user?.name.split(' ')[0] ?? '' })}
		subtitle={i18n.date(data.today, { dateStyle: 'full' })}
	/>

	<div class="stack">
		<section class="grid grid-stats" aria-label={i18n.t('dash.title')}>
			<Stat
				label={i18n.t('dash.parciantes')}
				value={String(data.totals.parciantes)}
				tone="var(--water)"
			>
				{#snippet icon()}<Users size={15} />{/snippet}
			</Stat>
			<Stat
				label={i18n.t('dash.acres')}
				value={i18n.number(data.totals.acres, 1)}
				tone="var(--sage)"
				hint={`${i18n.number(data.totals.shares, 1)} ${i18n.t('dash.shares').toLowerCase()}`}
			>
				{#snippet icon()}<Sprout size={15} />{/snippet}
			</Stat>
			{#if data.perms.includes('money.read')}
				<Stat
					label={i18n.t('dash.outstanding')}
					value={i18n.money(data.totals.outstandingCents)}
					tone="var(--adobe)"
				>
					{#snippet icon()}<Wallet size={15} />{/snippet}
				</Stat>
				<Stat label={i18n.t('dash.cash')} value={i18n.money(data.cashCents)} tone="var(--chamisa)">
					{#snippet icon()}<Coins size={15} />{/snippet}
				</Stat>
			{/if}
		</section>

		<div class="split">
			<section class="card ditch">
				<div class="card-header">
					<h2><Droplets size={20} /> {i18n.t('dash.nowOnDitch')}</h2>
					<a class="btn btn-sm" href="/field">{i18n.t('nav.field')} <ChevronRight size={16} /></a>
				</div>
				{#if data.current}
					<div class="now">
						<span class="badge water">{i18n.t('dash.gateOpen')}</span>
						<div class="now-name">{data.current.firstName} {data.current.lastName}</div>
						<div class="muted">
							{data.current.tractName}{data.current.headgate ? ` · ${data.current.headgate}` : ''}
						</div>
						<div class="meter" aria-hidden="true"><span style="width: {progress}%"></span></div>
						<div class="row between small muted">
							<span>{i18n.time(data.current.startsAt)}</span>
							<span>{formatDuration(data.current.minutes)}</span>
							<span>{i18n.time(data.current.endsAt)}</span>
						</div>
					</div>
				{/if}
				{#if data.next.length}
					<h3 class="small muted upnext">{i18n.t('dash.upNext')}</h3>
					<ul class="list">
						{#each data.next as turn (turn.id)}
							<li>
								<span class="avatar">{turn.firstName[0]}{turn.lastName[0]}</span>
								<span class="grow">
									<strong>{turn.firstName} {turn.lastName}</strong>
									<span class="small muted"> · {turn.tractName}</span>
								</span>
								<span class="small num">{i18n.dateTime(turn.startsAt)}</span>
							</li>
						{/each}
					</ul>
				{:else if !data.current}
					<Empty message={i18n.t('dash.noSchedule')}>
						{#snippet icon()}<Droplets size={36} />{/snippet}
						<a class="btn btn-sm" href="/turns">{i18n.t('turns.new')}</a>
					</Empty>
				{/if}
			</section>

			<div class="stack">
				<section class="card">
					<div class="card-header">
						<h2><CalendarClock size={20} /> {i18n.t('dash.deadlines')}</h2>
					</div>
					{#if data.deadlines.length}
						<ul class="list">
							{#each data.deadlines.slice(0, 6) as d, n (n)}
								<li>
									<a class="grow" href={d.href}>{deadlineLabel(d)}</a>
									<Deadline due={d.due} today={data.today} state={d.state} />
								</li>
							{/each}
						</ul>
					{:else}
						<p class="muted">{i18n.t('dash.noDeadlines')}</p>
					{/if}
				</section>

				<section class="card">
					<div class="card-header"><h2><Shovel size={20} /> {i18n.t('dash.cleaning')}</h2></div>
					{#if data.event}
						<a class="strong" href="/cleaning/{data.event.id}">{data.event.name}</a>
						<div class="muted small">
							{i18n.date(data.event.date, { dateStyle: 'full' })} · {data.event.meetTime}
						</div>
						<div class="row" style="margin-top: 0.6rem">
							<span class="badge {data.event.status === 'open' ? 'water' : ''}">
								{i18n.t(`cleaning.status.${data.event.status}` as MessageKey)}
							</span>
							<span class="badge sage">
								{i18n.t('dash.checkedIn', { count: data.event.present })}
							</span>
						</div>
					{:else}
						<p class="muted">{i18n.t('dash.noCleaning')}</p>
					{/if}
				</section>
			</div>
		</div>

		{#if data.perms.includes('money.read')}
			<section class="card card-flush">
				<div class="card-header" style="padding-bottom: 0.8rem">
					<h2><Receipt size={20} /> {i18n.t('dash.recentPayments')}</h2>
					<a class="btn btn-sm" href="/dues">{i18n.t('nav.dues')} <ChevronRight size={16} /></a>
				</div>
				{#if data.payments.length}
					<div class="table-wrap">
						<table>
							<thead>
								<tr>
									<th>{i18n.t('payment.receipt')}</th><th>{i18n.t('roll.parciante')}</th><th>
										{i18n.t('common.date')}
									</th><th>{i18n.t('payment.method')}</th><th class="num">
										{i18n.t('common.amount')}
									</th>
								</tr>
							</thead>
							<tbody>
								{#each data.payments as p (p.id)}
									<tr class:is-voided={p.voided}>
										<td class="mono">
											<a href="/receipts/{p.id}" target="_blank" rel="noopener">
												{String(p.receiptNo).padStart(5, '0')}
											</a>
										</td>
										<td>
											<a class="cell-link" href="/roll/{p.parcianteId}">
												{p.firstName}
												{p.lastName}
											</a>
										</td>
										<td class="nowrap">{i18n.date(p.paidOn)}</td>
										<td>{i18n.t(`payment.method.${p.method}` as MessageKey)}</td>
										<td class="num">{i18n.money(p.amountCents)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="muted" style="padding: 0 1.25rem 1.25rem">{i18n.t('dash.noPayments')}</p>
				{/if}
			</section>
		{/if}
	</div>
</div>

<style>
	.ditch {
		background:
			linear-gradient(
				180deg,
				color-mix(in srgb, var(--water-soft) 70%, transparent),
				transparent 60%
			),
			var(--surface);
	}

	.now {
		display: grid;
		gap: 0.35rem;
		padding: 1rem;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--line);
		margin-bottom: 0.5rem;
	}

	.now-name {
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 600;
	}

	.upnext {
		text-transform: uppercase;
		letter-spacing: 0.06em;
		margin: 1rem 0 0;
		font-family: var(--font);
	}
</style>
