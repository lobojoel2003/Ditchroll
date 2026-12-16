<script lang="ts">
	import { untrack } from 'svelte';
	import { getI18n } from '#lib/i18n/context.svelte.ts';

	// Its own component, so moving the slider never re-renders the other inputs
	// of the form (which would wipe what the user typed).
	let { initial = 100 }: { initial?: number } = $props();
	const i18n = getI18n();
	let supply = $state(untrack(() => initial));
</script>

<div class="field wide">
	<label for="supplyPercent">{i18n.t('turns.supply')}: <strong>{supply}%</strong></label>
	<input
		id="supplyPercent"
		name="supplyPercent"
		type="range"
		min="10"
		max="100"
		step="5"
		bind:value={supply}
	/>
	<span class="help">{i18n.t('turns.supplyHelp')}</span>
	<div class="meter" aria-hidden="true"><span style="width: {supply}%"></span></div>
</div>
