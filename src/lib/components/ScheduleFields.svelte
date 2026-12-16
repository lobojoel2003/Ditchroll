<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import { fieldText } from '#lib/forms.ts';
	import SupplySlider from './SupplySlider.svelte';

	let {
		values = {},
		errors = {}
	}: { values?: Record<string, unknown>; errors?: Record<string, string> } = $props();
	const i18n = getI18n();
	const v = (k: string, d = '') => fieldText(values, k, d);
</script>

<div class="form-grid">
	<label class="field wide">
		<span>{i18n.t('turns.name')}</span>
		<input name="name" required value={v('name')} placeholder={i18n.t('turns.namePlaceholder')} />
		{#if errors.name}<span class="error">{errors.name}</span>{/if}
	</label>
	<label class="field">
		<span>{i18n.t('turns.startsAt')}</span>
		<input name="startDate" type="date" required value={v('startDate')} />
		{#if errors.startDate}<span class="error">{errors.startDate}</span>{/if}
	</label>
	<label class="field">
		<span>{i18n.t('common.time')}</span>
		<input name="startTime" type="time" required value={v('startTime', '06:00')} />
	</label>
	<label class="field">
		<span>{i18n.t('turns.cycleHours')}</span>
		<input
			name="cycleHours"
			type="number"
			min="1"
			step="0.5"
			required
			value={v('cycleHours', '168')}
		/>
		<span class="help">{i18n.t('turns.cycleHelp')}</span>
	</label>
	<label class="field">
		<span>{i18n.t('turns.cycles')}</span>
		<input name="cycles" type="number" min="1" max="52" step="1" value={v('cycles', '1')} />
	</label>
	<label class="field">
		<span>{i18n.t('turns.basis')}</span>
		<select name="basis">
			<option value="acres" selected={v('basis', 'acres') === 'acres'}>
				{i18n.t('turns.basis.acres')}
			</option>
			<option value="shares" selected={v('basis') === 'shares'}>
				{i18n.t('turns.basis.shares')}
			</option>
		</select>
	</label>
	<SupplySlider initial={Number(v('supplyPercent', '100'))} />
	<label class="field wide">
		<span>{i18n.t('common.notes')}</span>
		<textarea name="notes" rows="2">{v('notes')}</textarea>
	</label>
</div>
