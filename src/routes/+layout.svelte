<script lang="ts">
	import '../app.css';
	import { untrack } from 'svelte';
	import { I18nState, setI18n } from '#lib/i18n/context.svelte.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const i18n = untrack(() => new I18nState(data.locale, data.tz));
	setI18n(i18n);
	$effect.pre(() => i18n.update(data.locale, data.tz));
</script>

{@render children()}
