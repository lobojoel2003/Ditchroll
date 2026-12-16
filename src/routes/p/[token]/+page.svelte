<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import LangToggle from '#lib/components/LangToggle.svelte';
	import { formatDuration } from '#lib/domain/turns.ts';
	import Droplets from '@lucide/svelte/icons/droplets';
	import Wallet from '@lucide/svelte/icons/wallet';
	import Shovel from '@lucide/svelte/icons/shovel';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
</script>

<svelte:head>
	<title>{i18n.t('member.title')} · {data.acequiaName}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="member">
	<header>
		<img src="/logo.svg" alt="" width="40" height="40" />
		<span class="grow">
			<strong>{data.acequiaName}</strong><small>{i18n.t('member.title')}</small>
		</span>
		<LangToggle compact />
	</header>

	<main class="page page-narrow stack">
		<h1>{i18n.t('member.hello', { name: data.firstName })}</h1>
		<p class="muted">{data.tracts.map((t) => t.name).join(' · ')}</p>

		<section class="card">
			<div class="card-header"><h2><Droplets size={20} /> {i18n.t('member.turns')}</h2></div>
			{#if data.turns.length}
				<ul class="list">
					{#each data.turns as t (t.id)}
						<li>
							<span class="grow">
								<strong>{i18n.dateTime(t.startsAt)}</strong>
								<div class="small muted">{t.tractName}{t.headgate ? ` · ${t.headgate}` : ''}</div>
							</span>
							<span class="badge water">{formatDuration(t.minutes)}</span>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="muted">{i18n.t('roll.noTurns')}</p>
			{/if}
		</section>

		<div class="grid grid-2">
			<section class="card">
				<div class="card-header"><h2><Wallet size={20} /> {i18n.t('member.balance')}</h2></div>
				<p class="big">{i18n.money(Math.max(0, data.balanceCents))}</p>
				<span class="badge {data.balanceCents > 0 ? 'adobe' : 'sage'}">
					{data.balanceCents > 0
						? i18n.t('roll.owes', { amount: i18n.money(data.balanceCents) })
						: i18n.t('roll.paidUp')}
				</span>
			</section>
			<section class="card">
				<div class="card-header"><h2><Shovel size={20} /> {i18n.t('member.labor')}</h2></div>
				<p class="big">{data.laborOwed}</p>
				<p class="small muted">{i18n.t('member.laborOwed', { count: data.laborOwed })}</p>
			</section>
		</div>

		<section class="card qr-card">
			<div class="card-header"><h2><QrCode size={20} /> {i18n.t('member.card')}</h2></div>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- SVG generated on the server by the qrcode library from our own URL -->
			<div class="qr" aria-hidden="true">{@html data.qr}</div>
			<p class="small muted">{i18n.t('member.cardHelp')}</p>
		</section>

		<p class="small muted center">{i18n.t('member.private')}</p>
	</main>
</div>

<style>
	.member header {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.8rem 1rem;
		background: var(--surface);
		border-bottom: 1px solid var(--line);
	}

	.member header img {
		border-radius: 10px;
	}

	.member header .grow {
		flex: 1;
		display: grid;
		line-height: 1.2;
	}

	.member header small {
		color: var(--muted);
	}

	.big {
		font-family: var(--font-display);
		font-size: 2.2rem;
		font-weight: 600;
		margin: 0 0 0.3rem;
	}

	.qr-card {
		display: grid;
		justify-items: center;
		text-align: center;
	}

	.qr-card .card-header {
		width: 100%;
	}

	.qr {
		width: min(260px, 80vw);
		background: #fff;
		padding: 10px;
		border-radius: 12px;
	}

	.center {
		text-align: center;
	}
</style>
