<script lang="ts">
	import type { Snippet } from 'svelte';
	import LangToggle from '#lib/components/LangToggle.svelte';
	import { getI18n } from '#lib/i18n/context.svelte.ts';

	let { children }: { children: Snippet } = $props();
	const i18n = getI18n();
</script>

<div class="auth">
	<div class="lang"><LangToggle /></div>
	<div class="panel">
		<div class="brand">
			<img src="/logo.svg" alt="" width="56" height="56" />
			<div>
				<strong>Ditchroll</strong>
				<span>{i18n.t('app.tagline')}</span>
			</div>
		</div>
		{@render children()}
	</div>
</div>

<style>
	.auth {
		min-height: 100dvh;
		display: grid;
		place-items: center;
		padding: 2rem 1rem;
		background:
			radial-gradient(
				ellipse at 20% 0%,
				color-mix(in srgb, var(--water) 18%, transparent),
				transparent 55%
			),
			radial-gradient(
				ellipse at 100% 100%,
				color-mix(in srgb, var(--adobe) 14%, transparent),
				transparent 50%
			),
			var(--paper);
	}

	.lang {
		position: fixed;
		top: 1rem;
		right: 1rem;
	}

	.panel {
		width: min(100%, 560px);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 20px;
		box-shadow: var(--shadow-lg);
		padding: clamp(1.25rem, 1rem + 2vw, 2.25rem);
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		margin-bottom: 1.5rem;
	}

	.brand img {
		border-radius: 14px;
	}

	.brand div {
		display: grid;
	}

	.brand strong {
		font-family: var(--font-display);
		font-size: 1.6rem;
		line-height: 1.1;
	}

	.brand span {
		color: var(--muted);
		font-size: 0.92rem;
	}
</style>
