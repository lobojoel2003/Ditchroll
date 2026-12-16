<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { onMount, type Component } from 'svelte';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import type { Permission } from '#lib/domain/roles.ts';
	import LangToggle from '#lib/components/LangToggle.svelte';
	import House from '@lucide/svelte/icons/house';
	import Users from '@lucide/svelte/icons/users';
	import Droplets from '@lucide/svelte/icons/droplets';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import Shovel from '@lucide/svelte/icons/shovel';
	import HandCoins from '@lucide/svelte/icons/hand-coins';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import Gavel from '@lucide/svelte/icons/gavel';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Archive from '@lucide/svelte/icons/archive';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import Settings from '@lucide/svelte/icons/settings';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import WifiOff from '@lucide/svelte/icons/wifi-off';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const i18n = getI18n();

	interface NavItem {
		href: string;
		label: MessageKey;
		icon: Component<{ size?: number }>;
		perm?: Permission;
	}

	const groups: { title?: MessageKey; items: NavItem[] }[] = [
		{
			items: [
				{ href: '/', label: 'nav.dashboard', icon: House },
				{ href: '/roll', label: 'nav.roll', icon: Users, perm: 'roll.read' }
			]
		},
		{
			title: 'nav.water',
			items: [
				{ href: '/turns', label: 'nav.turns', icon: Droplets, perm: 'roll.read' },
				{ href: '/field', label: 'nav.field', icon: Smartphone, perm: 'roll.read' },
				{ href: '/cleaning', label: 'nav.cleaning', icon: Shovel, perm: 'roll.read' }
			]
		},
		{
			title: 'nav.money',
			items: [
				{ href: '/dues', label: 'nav.dues', icon: HandCoins, perm: 'money.read' },
				{ href: '/ledger', label: 'nav.ledger', icon: BookOpen, perm: 'money.read' },
				{ href: '/reports', label: 'nav.reports', icon: ChartColumn, perm: 'money.read' }
			]
		},
		{
			title: 'nav.governance',
			items: [
				{ href: '/meetings', label: 'nav.meetings', icon: Gavel },
				{ href: '/records', label: 'nav.records', icon: ScrollText },
				{ href: '/assets', label: 'nav.assets', icon: Archive },
				{ href: '/messages', label: 'nav.messages', icon: MessageSquare, perm: 'sms.send' }
			]
		}
	];

	const bottom: NavItem[] = [
		{ href: '/', label: 'nav.dashboard', icon: House },
		{ href: '/roll', label: 'nav.roll', icon: Users },
		{ href: '/turns', label: 'field.tab.turns', icon: Droplets },
		{ href: '/field', label: 'nav.field', icon: Smartphone }
	];

	const visible = (item: NavItem) => !item.perm || data.perms.includes(item.perm);
	const isActive = (href: string) =>
		href === '/'
			? page.url.pathname === '/'
			: page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);

	let open = $state(false);
	let online = $state(true);

	afterNavigate(() => {
		open = false;
	});

	onMount(() => {
		online = navigator.onLine;
		const on = () => (online = true);
		const off = () => (online = false);
		addEventListener('online', on);
		addEventListener('offline', off);
		return () => {
			removeEventListener('online', on);
			removeEventListener('offline', off);
		};
	});

	const initials = $derived(
		(data.user?.name ?? '?')
			.split(/\s+/)
			.map((w: string) => w[0])
			.slice(0, 2)
			.join('')
			.toUpperCase()
	);
</script>

<a class="skip" href="#main">{i18n.t('app.skip')}</a>

<div class="shell" class:open>
	<aside class="sidebar" aria-label={i18n.t('app.menu')}>
		<a class="brand" href="/">
			<img src="/logo.svg" alt="" width="36" height="36" />
			<span>
				<strong>Ditchroll</strong>
				<small>{data.acequiaName}</small>
			</span>
		</a>
		<nav>
			{#each groups as group, gi (gi)}
				{@const items = group.items.filter(visible)}
				{#if items.length}
					<div class="nav-group">
						{#if group.title}<div class="nav-title">{i18n.t(group.title)}</div>{/if}
						{#each items as item (item.href)}
							<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}>
								<item.icon size={18} />
								<span>{i18n.t(item.label)}</span>
							</a>
						{/each}
					</div>
				{/if}
			{/each}
		</nav>
		<div class="sidebar-foot">
			{#if data.perms.includes('settings.write')}
				<a href="/settings" aria-current={isActive('/settings') ? 'page' : undefined}>
					<Settings size={18} /><span>{i18n.t('nav.settings')}</span>
				</a>
			{/if}
			<div class="me">
				<span class="avatar" aria-hidden="true">{initials}</span>
				<span class="grow">
					<strong>{data.user?.name}</strong>
					<small>{data.user ? i18n.t(`role.${data.user.role}` as MessageKey) : ''}</small>
				</span>
				<form method="POST" action="/logout">
					<button
						class="icon-btn"
						type="submit"
						title={i18n.t('nav.logout')}
						aria-label={i18n.t('nav.logout')}
					>
						<LogOut size={18} />
					</button>
				</form>
			</div>
			<div class="row between">
				<LangToggle />
				<a
					class="small muted version"
					href="https://github.com/lobojoel2003/Ditchroll"
					rel="noopener"
				>
					v{data.version.app}·{data.version.build}
				</a>
			</div>
		</div>
	</aside>

	<button
		class="scrim"
		aria-label={i18n.t('app.close')}
		onclick={() => (open = false)}
		tabindex="-1"
	></button>

	<div class="main-col">
		<header class="topbar">
			<button
				class="icon-btn"
				onclick={() => (open = !open)}
				aria-label={i18n.t('app.menu')}
				aria-expanded={open}
			>
				{#if open}<X size={22} />{:else}<Menu size={22} />{/if}
			</button>
			<a class="brand-sm" href="/">
				<img src="/logo.svg" alt="" width="28" height="28" />
				<strong>{data.acequiaName}</strong>
			</a>
			<LangToggle compact />
		</header>

		{#if !online}
			<div class="offline-bar" role="status"><WifiOff size={16} /> {i18n.t('app.offline')}</div>
		{/if}

		<main id="main">
			{@render children()}
		</main>

		<footer class="foot no-print">
			<span>
				{i18n.t('app.version', {
					version: data.version.app,
					build: data.version.build,
					sha: data.version.sha
				})}
			</span>
			<a href="https://github.com/lobojoel2003/Ditchroll" rel="noopener">{i18n.t('app.source')}</a>
		</footer>

		<nav class="bottom-nav" aria-label={i18n.t('app.menu')}>
			{#each bottom.filter(visible) as item (item.href)}
				<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}>
					<item.icon size={20} />
					<span>{i18n.t(item.label)}</span>
				</a>
			{/each}
		</nav>
	</div>
</div>

<style>
	.shell {
		min-height: 100dvh;
		display: grid;
		grid-template-columns: var(--sidebar) minmax(0, 1fr);
	}

	.sidebar {
		position: sticky;
		top: 0;
		height: 100dvh;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 1.1rem 0.9rem;
		background: var(--surface);
		border-right: 1px solid var(--line);
		overflow-y: auto;
		z-index: 30;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.3rem 0.5rem 0.6rem;
		color: var(--ink);
		text-decoration: none;
	}

	.brand img {
		border-radius: 10px;
	}

	.brand span {
		display: grid;
		line-height: 1.2;
		min-width: 0;
	}

	.brand strong {
		font-family: var(--font-display);
		font-size: 1.2rem;
	}

	.brand small {
		color: var(--muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	nav {
		display: grid;
		gap: 1rem;
	}

	.nav-group {
		display: grid;
		gap: 2px;
	}

	.nav-title {
		font-size: 0.72rem;
		font-weight: 700;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--muted);
		padding: 0 0.75rem 0.25rem;
	}

	.sidebar a[href]:not(.brand):not(.version) {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.55rem 0.75rem;
		border-radius: 10px;
		color: var(--ink-2);
		text-decoration: none;
		font-weight: 550;
	}

	.sidebar a[href]:not(.brand):not(.version):hover {
		background: var(--surface-2);
		color: var(--ink);
	}

	.sidebar a[aria-current='page'] {
		background: var(--water-soft) !important;
		color: var(--water-ink) !important;
	}

	.sidebar-foot {
		margin-top: auto;
		display: grid;
		gap: 0.6rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--line);
	}

	.me {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.3rem 0.4rem;
	}

	.me .grow {
		display: grid;
		flex: 1;
		min-width: 0;
		line-height: 1.25;
	}

	.me small {
		color: var(--muted);
		font-size: 0.78rem;
	}

	.version {
		text-decoration: none;
		font-family: var(--font-mono);
	}

	.main-col {
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	main {
		flex: 1;
	}

	.topbar {
		display: none;
	}

	.scrim {
		display: none;
	}

	.offline-bar {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 0.45rem 1rem;
		background: var(--chamisa-soft);
		color: var(--ink);
		font-size: 0.88rem;
		font-weight: 600;
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 1rem clamp(1rem, 0.6rem + 2vw, 2.25rem) 1.5rem;
		color: var(--muted);
		font-size: 0.8rem;
		max-width: 1180px;
		width: 100%;
		margin: 0 auto;
	}

	.bottom-nav {
		display: none;
	}

	@media (max-width: 960px) {
		.shell {
			grid-template-columns: minmax(0, 1fr);
		}

		.sidebar {
			position: fixed;
			inset: 0 auto 0 0;
			width: min(86vw, 300px);
			transform: translateX(-105%);
			transition: transform 0.2s ease;
			box-shadow: var(--shadow-lg);
		}

		.open .sidebar {
			transform: none;
		}

		.open .scrim {
			display: block;
			position: fixed;
			inset: 0;
			border: 0;
			background: rgb(0 0 0 / 0.35);
			z-index: 20;
		}

		.topbar {
			position: sticky;
			top: 0;
			z-index: 10;
			display: flex;
			align-items: center;
			gap: 0.5rem;
			padding: 0.5rem 0.75rem;
			padding-top: max(0.5rem, env(safe-area-inset-top));
			background: color-mix(in srgb, var(--surface) 92%, transparent);
			backdrop-filter: blur(10px);
			border-bottom: 1px solid var(--line);
		}

		.brand-sm {
			flex: 1;
			display: flex;
			align-items: center;
			gap: 0.5rem;
			color: var(--ink);
			text-decoration: none;
			min-width: 0;
		}

		.brand-sm img {
			border-radius: 8px;
		}

		.brand-sm strong {
			font-family: var(--font-display);
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		.foot {
			padding-bottom: 5.5rem;
		}

		.bottom-nav {
			position: fixed;
			inset: auto 0 0 0;
			z-index: 10;
			display: grid;
			grid-template-columns: repeat(4, 1fr);
			padding: 0.3rem 0.4rem;
			padding-bottom: max(0.3rem, env(safe-area-inset-bottom));
			background: color-mix(in srgb, var(--surface) 94%, transparent);
			backdrop-filter: blur(10px);
			border-top: 1px solid var(--line);
		}

		.bottom-nav a {
			display: grid;
			justify-items: center;
			gap: 0.1rem;
			padding: 0.35rem 0.2rem;
			border-radius: 10px;
			color: var(--muted);
			text-decoration: none;
			font-size: 0.7rem;
			font-weight: 600;
			text-align: center;
		}

		.bottom-nav a[aria-current='page'] {
			color: var(--water-ink);
			background: var(--water-soft);
		}
	}
</style>
