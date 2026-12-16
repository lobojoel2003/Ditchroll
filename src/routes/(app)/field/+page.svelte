<script lang="ts">
	import { onMount } from 'svelte';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import QrScanner from '#lib/components/QrScanner.svelte';
	import {
		applyLocally,
		loadSnapshot,
		newId,
		pendingMutations,
		queueMutation,
		saveSnapshot,
		sync
	} from '#lib/offline/store.ts';
	import {
		tokenFromQr,
		type FieldMutation,
		type FieldParciante,
		type FieldSnapshot,
		type FieldTurn
	} from '#lib/offline/types.ts';
	import { smsHref, turnReminderText } from '#lib/domain/messages.ts';
	import { formatDuration } from '#lib/domain/turns.ts';
	import { todayIn, addDays } from '#lib/domain/dates.ts';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Phone from '@lucide/svelte/icons/phone';
	import Check from '@lucide/svelte/icons/check';
	import Search from '@lucide/svelte/icons/search';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import Cloud from '@lucide/svelte/icons/cloud';
	import Droplets from '@lucide/svelte/icons/droplets';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const canTurns = $derived(data.perms.includes('turns.write'));
	const canCleaning = $derived(data.perms.includes('cleaning.write'));

	let snapshot = $state<FieldSnapshot | null>(null);
	let pending = $state(0);
	let online = $state(true);
	let syncing = $state(false);
	let tab = $state<'turns' | 'cleaning' | 'roll'>('turns');
	let now = $state(Date.now());
	let query = $state('');
	let toast = $state<{ text: string; tone: 'success' | 'warning' | 'error' } | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;

	function flash(text: string, tone: 'success' | 'warning' | 'error' = 'success') {
		toast = { text, tone };
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = null), 3500);
	}

	async function refresh() {
		if (syncing) return;
		syncing = true;
		try {
			const result = await sync();
			snapshot = result.snapshot;
		} catch {
			/* offline or signed out: keep the local copy */
		} finally {
			pending = (await pendingMutations()).length;
			syncing = false;
		}
	}

	async function mutate(m: FieldMutation) {
		if (!snapshot) return;
		// A plain copy: IndexedDB and structuredClone cannot store Svelte's reactive proxies.
		const next = applyLocally($state.snapshot<FieldSnapshot>(snapshot), m);
		snapshot = next;
		await saveSnapshot(next);
		await queueMutation(m);
		pending = (await pendingMutations()).length;
		if (navigator.onLine) void refresh();
	}

	let offlineReady = $state(false);

	/**
	 * Make sure this page itself is stored for offline use. On a first visit the
	 * service worker is not controlling the page yet, so ask the active worker
	 * directly, then confirm the page really is in the cache.
	 */
	async function prepareOffline() {
		if (!('serviceWorker' in navigator) || !('caches' in window)) return;
		const registration = await navigator.serviceWorker.ready;
		registration.active?.postMessage({ type: 'warm', urls: ['/field'] });
		for (let attempt = 0; attempt < 30 && !offlineReady; attempt++) {
			offlineReady = Boolean(await caches.match('/field', { ignoreVary: true }));
			if (!offlineReady) await new Promise((resolve) => setTimeout(resolve, 500));
		}
	}

	onMount(() => {
		online = navigator.onLine;
		void (async () => {
			snapshot = await loadSnapshot();
			pending = (await pendingMutations()).length;
			await refresh();
			await prepareOffline();
		})();
		const on = () => {
			online = true;
			void refresh();
		};
		const off = () => (online = false);
		addEventListener('online', on);
		addEventListener('offline', off);
		const clock = setInterval(() => (now = Date.now()), 20_000);
		const poll = setInterval(() => navigator.onLine && void refresh(), 120_000);
		return () => {
			removeEventListener('online', on);
			removeEventListener('offline', off);
			clearInterval(clock);
			clearInterval(poll);
		};
	});

	const people = $derived(new Map((snapshot?.parciantes ?? []).map((p) => [p.id, p])));
	const tz = $derived(snapshot?.acequia.timezone ?? i18n.tz);
	const today = $derived(todayIn(tz, new Date(now)));
	const tomorrow = $derived(addDays(today, 1));

	const turns = $derived(
		[...(snapshot?.turns ?? [])]
			.sort((a, b) => a.startsAt.localeCompare(b.startsAt))
			.filter((t) => Date.parse(t.endsAt) > now - 3_600_000)
	);
	const current = $derived(
		turns.find((t) => Date.parse(t.startsAt) <= now && now < Date.parse(t.endsAt))
	);
	const upcoming = $derived(turns.filter((t) => Date.parse(t.startsAt) > now));
	const groups = $derived.by(() => {
		const g: { key: MessageKey; items: FieldTurn[] }[] = [
			{ key: 'field.today', items: [] },
			{ key: 'field.tomorrow', items: [] },
			{ key: 'field.later', items: [] }
		];
		for (const t of upcoming) {
			const day = todayIn(tz, new Date(t.startsAt));
			(day === today ? g[0] : day === tomorrow ? g[1] : g[2]).items.push(t);
		}
		return g.filter((x) => x.items.length);
	});

	const relative = (ms: number) => {
		const mins = Math.max(0, Math.round(ms / 60_000));
		return formatDuration(mins);
	};

	const nameOf = (id: number) => {
		const p = people.get(id);
		return p ? `${p.firstName} ${p.lastName}` : '—';
	};

	const textFor = (t: FieldTurn) => {
		const p = people.get(t.parcianteId);
		if (!p || !snapshot) return '';
		return turnReminderText(
			{ name: snapshot.acequia.name, signature: snapshot.acequia.signature, timezone: tz },
			p.locale,
			t
		);
	};

	function setStatus(t: FieldTurn, status: FieldTurn['status']) {
		void mutate({
			id: newId(),
			at: new Date().toISOString(),
			type: 'turnStatus',
			turnId: t.id,
			status
		});
	}

	function texted(t: FieldTurn) {
		void mutate({ id: newId(), at: new Date().toISOString(), type: 'turnNotified', turnId: t.id });
	}

	/* ---------------------------------------------------------------- cleaning */

	const attendance = $derived(new Map((snapshot?.attendance ?? []).map((a) => [a.parcianteId, a])));
	const roster = $derived(
		(snapshot?.parciantes ?? []).filter((p) => p.laborOwed > 0 || attendance.has(p.id))
	);
	const present = $derived(roster.filter((p) => attendance.has(p.id)));
	const peones = $derived([...attendance.values()].reduce((a, x) => a + x.peones, 0));

	function signIn(p: FieldParciante, method: 'qr' | 'manual', count?: number) {
		if (!snapshot?.event) return;
		const existing = attendance.get(p.id);
		if (existing && count === undefined) {
			flash(i18n.t('field.alreadyIn', { name: `${p.firstName} ${p.lastName}` }), 'warning');
			return;
		}
		void mutate({
			id: newId(),
			at: new Date().toISOString(),
			type: 'checkin',
			eventId: snapshot.event.id,
			parcianteId: p.id,
			peones: count ?? Math.max(1, p.laborOwed),
			method: existing?.method ?? method
		});
		if (!existing) flash(i18n.t('field.checkedIn', { name: `${p.firstName} ${p.lastName}` }));
	}

	function signOut(p: FieldParciante) {
		if (!snapshot?.event) return;
		void mutate({
			id: newId(),
			at: new Date().toISOString(),
			type: 'checkout',
			eventId: snapshot.event.id,
			parcianteId: p.id
		});
	}

	function onscan(text: string) {
		const token = tokenFromQr(text);
		const p = token ? snapshot?.parciantes.find((x) => x.token === token) : undefined;
		if (!p) {
			flash(i18n.t('field.unknownCode'), 'error');
			return;
		}
		signIn(p, 'qr');
	}

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const list = snapshot?.parciantes ?? [];
		if (!q) return list;
		return list.filter(
			(p) =>
				`${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
				p.tracts.some((t) => t.toLowerCase().includes(q)) ||
				p.phone.includes(q)
		);
	});
</script>

<svelte:head><title>{i18n.t('field.title')} · Ditchroll</title></svelte:head>

<div class="page page-narrow field">
	<PageHeader
		eyebrow={snapshot?.acequia.name ?? data.acequiaName}
		title={i18n.t('field.title')}
		subtitle={i18n.t('field.subtitle')}
	/>

	<div class="syncbar card">
		<span class="state" class:off={!online}>
			{#if online}<Cloud size={18} />{:else}<CloudOff size={18} />{/if}
			{online ? i18n.t('app.online') : i18n.t('app.offline')}
		</span>
		<span class="small muted grow">
			{snapshot
				? i18n.t('field.lastSync', { time: i18n.dateTime(snapshot.generatedAt) })
				: i18n.t('field.neverSynced')}
			{#if pending}<br /><strong class="pending">
					{i18n.t('field.pending', { count: pending })}
				</strong>{/if}
			{#if offlineReady}<br /><span class="ready">
					<Check size={14} />
					{i18n.t('field.offlineReady')}
				</span>{/if}
		</span>
		<button class="btn btn-sm" onclick={refresh} disabled={syncing || !online}>
			<span class:spin={syncing}><RefreshCw size={16} /></span>
			{i18n.t('field.syncNow')}
		</button>
	</div>

	<div class="tabs" role="tablist">
		<button role="tab" aria-selected={tab === 'turns'} onclick={() => (tab = 'turns')}>
			{i18n.t('field.tab.turns')}
		</button>
		<button role="tab" aria-selected={tab === 'cleaning'} onclick={() => (tab = 'cleaning')}>
			{i18n.t('field.tab.cleaning')}
		</button>
		<button role="tab" aria-selected={tab === 'roll'} onclick={() => (tab = 'roll')}>
			{i18n.t('field.tab.roll')}
		</button>
	</div>

	{#if toast}
		<div class="alert {toast.tone} toast" role="status">{toast.text}</div>
	{/if}

	{#if !snapshot}
		<div class="card empty">
			<CloudOff size={36} />
			<p>{i18n.t('field.noData')}</p>
		</div>
	{:else if tab === 'turns'}
		<div class="stack">
			{#if current}
				{@const p = people.get(current.parcianteId)}
				{@const pct =
					((now - Date.parse(current.startsAt)) /
						(Date.parse(current.endsAt) - Date.parse(current.startsAt))) *
					100}
				<section class="card now">
					<span class="badge water"><Droplets size={14} /> {i18n.t('field.gateOpenNow')}</span>
					<h2>{nameOf(current.parcianteId)}</h2>
					<p class="muted">{current.tractName}{current.headgate ? ` · ${current.headgate}` : ''}</p>
					<div class="meter"><span style="width: {Math.min(100, Math.max(0, pct))}%"></span></div>
					<div class="row between small">
						<span>{i18n.time(current.startsAt)}</span>
						<strong>
							{i18n.t('field.endsIn', { time: relative(Date.parse(current.endsAt) - now) })}
						</strong>
						<span>{i18n.time(current.endsAt)}</span>
					</div>
					<div class="row actions">
						{#if p?.phone}
							<a class="btn" href="tel:{p.phone}"><Phone size={18} /> {i18n.t('field.call')}</a>
						{/if}
						{#if canTurns && current.status !== 'done'}
							<button class="btn btn-primary" onclick={() => setStatus(current, 'done')}>
								<Check size={18} />
								{i18n.t('field.markDone')}
							</button>
						{/if}
					</div>
				</section>
			{/if}

			{#each groups as g (g.key)}
				<section class="card card-flush">
					<div class="card-header"><h2>{i18n.t(g.key)}</h2></div>
					<ul class="list turns">
						{#each g.items as t (t.id)}
							{@const p = people.get(t.parcianteId)}
							<li>
								<div class="when">
									<strong>{i18n.time(t.startsAt)}</strong>
									<span class="small muted">{formatDuration(t.minutes)}</span>
								</div>
								<div class="grow">
									<strong>{nameOf(t.parcianteId)}</strong>
									<div class="small muted">{t.tractName}{t.headgate ? ` · ${t.headgate}` : ''}</div>
									<div class="small">
										{#if t.status !== 'scheduled'}<span class="badge">
												{i18n.t(`turns.turn.${t.status}` as MessageKey)}
											</span>{/if}
										{#if t.notifiedAt}<span class="badge sage">
												{i18n.t('turns.notified')}
											</span>{:else}<span class="muted">
												{i18n.t('field.opensIn', { time: relative(Date.parse(t.startsAt) - now) })}
											</span>{/if}
									</div>
								</div>
								<div class="btns">
									{#if p?.phone}
										<a
											class="btn btn-sm {t.notifiedAt ? '' : 'btn-primary'}"
											href={smsHref(p.phone, textFor(t))}
											onclick={() => canTurns && !t.notifiedAt && texted(t)}
										>
											<MessageCircle size={16} />
											{i18n.t('field.text')}
										</a>
									{:else}
										<span class="small muted">{i18n.t('field.noPhone')}</span>
									{/if}
									{#if canTurns}
										<select
											aria-label={i18n.t('common.status')}
											value={t.status}
											onchange={(e) => setStatus(t, e.currentTarget.value as FieldTurn['status'])}
										>
											{#each ['scheduled', 'open', 'done', 'skipped'] as st (st)}
												<option value={st}>{i18n.t(`turns.turn.${st}` as MessageKey)}</option>
											{/each}
										</select>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				</section>
			{:else}
				{#if !current}<div class="card empty">
						<Droplets size={36} />
						<p>{i18n.t('field.noTurns')}</p>
					</div>{/if}
			{/each}
		</div>
	{:else if tab === 'cleaning'}
		{#if !snapshot.event}
			<div class="card empty">
				<p>{i18n.t('field.noEvent')}</p>
				<a class="btn" href="/cleaning">{i18n.t('nav.cleaning')}</a>
			</div>
		{:else}
			<div class="stack">
				<section class="card">
					<h2>{snapshot.event.name}</h2>
					<p class="muted small">
						{i18n.date(snapshot.event.date, { dateStyle: 'full' })} · {snapshot.event
							.meetTime}{snapshot.event.location ? ` · ${snapshot.event.location}` : ''}
					</p>
					<p class="strong">
						{i18n.t('cleaning.summary', { present: present.length, total: roster.length, peones })}
					</p>
					{#if canCleaning}<QrScanner {onscan} />{/if}
				</section>
				<section class="card card-flush">
					<div class="card-header">
						<label class="search" style="max-width: none">
							<Search size={18} />
							<span class="sr-only">{i18n.t('common.search')}</span>
							<input type="search" bind:value={query} placeholder={i18n.t('cleaning.manual')} />
						</label>
					</div>
					<ul class="list roster">
						{#each roster.filter((p) => filtered.includes(p)) as p (p.id)}
							{@const a = attendance.get(p.id)}
							<li class:in={a}>
								<div class="grow">
									<strong>{p.firstName} {p.lastName}</strong>
									<div class="small muted">
										{i18n.t('field.owed', { count: p.laborOwed })}{#if a}
											· {i18n.t('field.provided', { count: a.peones })}{/if}
									</div>
								</div>
								{#if canCleaning}
									{#if a}
										<div class="stepper" aria-label={i18n.t('field.peones')}>
											<button
												class="icon-btn"
												aria-label="−"
												onclick={() =>
													a.peones <= 1 ? signOut(p) : signIn(p, 'manual', a.peones - 1)}
											>
												<Minus size={16} />
											</button>
											<span class="num">{a.peones}</span>
											<button
												class="icon-btn"
												aria-label="+"
												onclick={() => signIn(p, 'manual', a.peones + 1)}
											>
												<Plus size={16} />
											</button>
										</div>
									{:else}
										<button class="btn btn-sm" onclick={() => signIn(p, 'manual')}>
											{i18n.t('field.signIn')}
										</button>
									{/if}
								{/if}
							</li>
						{/each}
					</ul>
				</section>
			</div>
		{/if}
	{:else}
		<section class="card card-flush">
			<div class="card-header">
				<label class="search" style="max-width: none">
					<Search size={18} />
					<span class="sr-only">{i18n.t('common.search')}</span>
					<input
						type="search"
						bind:value={query}
						placeholder={i18n.t('common.searchPlaceholder')}
					/>
				</label>
			</div>
			<ul class="list roster">
				{#each filtered as p (p.id)}
					<li>
						<span class="avatar">{p.firstName[0]}{p.lastName[0]}</span>
						<div class="grow">
							<strong>{p.firstName} {p.lastName}</strong>
							<div class="small muted">{p.tracts.join(' · ') || '—'}</div>
							<div class="small">
								<span class="badge chamisa">
									{i18n.t('roll.laborUnit', { count: p.laborOwed })}
								</span>
								{#if p.balanceCents > 0}<span class="badge adobe">
										{i18n.t('roll.owes', { amount: i18n.money(p.balanceCents) })}
									</span>{/if}
							</div>
						</div>
						{#if p.phone}
							<a class="icon-btn" href="tel:{p.phone}" aria-label={i18n.t('field.call')}>
								<Phone size={18} />
							</a>
							<a class="icon-btn" href="sms:{p.phone}" aria-label={i18n.t('field.text')}>
								<MessageCircle size={18} />
							</a>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<p class="small muted hint">{i18n.t('field.installHint')}</p>
</div>

<style>
	.field {
		display: grid;
		gap: 1rem;
	}

	.field :global(.page-header) {
		margin-bottom: 0;
	}

	.syncbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.8rem;
		padding: 0.75rem 1rem;
	}

	.syncbar .grow {
		flex: 1 1 12rem;
	}

	.state {
		white-space: nowrap;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-weight: 700;
		color: var(--sage);
	}

	.state.off {
		color: var(--adobe);
	}

	.pending {
		color: var(--adobe);
	}

	.ready {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		color: var(--sage);
		font-weight: 600;
	}

	.spin {
		display: inline-flex;
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.toast {
		position: sticky;
		top: 4rem;
		z-index: 5;
		box-shadow: var(--shadow-lg);
	}

	.now {
		display: grid;
		gap: 0.45rem;
		background:
			linear-gradient(135deg, color-mix(in srgb, var(--water-soft) 90%, transparent), transparent),
			var(--surface);
		border-color: color-mix(in srgb, var(--water) 35%, var(--line));
	}

	.now h2 {
		font-size: 1.7rem;
		margin: 0.2rem 0 0;
	}

	.now p {
		margin: 0;
	}

	.actions {
		margin-top: 0.4rem;
	}

	.turns li,
	.roster li {
		padding: 0.8rem 1.1rem;
		flex-wrap: wrap;
	}

	.when {
		display: grid;
		min-width: 4.5rem;
		font-variant-numeric: tabular-nums;
	}

	.btns {
		display: flex;
		gap: 0.4rem;
		align-items: center;
	}

	.btns select {
		width: auto;
		min-height: 2rem;
		padding: 0.2rem 0.5rem;
		font-size: 0.85rem;
	}

	.roster li.in {
		background: color-mix(in srgb, var(--sage-soft) 60%, transparent);
	}

	.stepper {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		padding: 0.1rem;
		background: var(--surface);
	}

	.stepper .num {
		min-width: 1.6rem;
		text-align: center;
		font-weight: 700;
	}

	.hint {
		text-align: center;
	}
</style>
