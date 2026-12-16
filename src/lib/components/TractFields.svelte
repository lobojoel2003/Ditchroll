<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import { fieldText } from '#lib/forms.ts';

	let { values = {} }: { values?: Record<string, unknown> } = $props();
	const i18n = getI18n();
	const v = (k: string) => fieldText(values, k);
</script>

<div class="form-grid">
	<label class="field wide">
		<span>{i18n.t('tract.name')}</span>
		<input name="name" required value={v('name')} placeholder={i18n.t('tract.namePlaceholder')} />
	</label>
	<label class="field">
		<span>{i18n.t('tract.acres')}</span>
		<input
			name="acres"
			type="number"
			step="0.01"
			min="0"
			inputmode="decimal"
			value={v('acres')}
			required
		/>
	</label>
	<label class="field">
		<span>{i18n.t('tract.shares')}</span>
		<input
			name="shares"
			type="number"
			step="0.01"
			min="0"
			inputmode="decimal"
			value={v('shares')}
			required
		/>
	</label>
	<label class="field">
		<span>{i18n.t('tract.waterRight')}</span>
		<input
			name="waterRightFile"
			value={v('waterRightFile')}
			placeholder={i18n.t('tract.waterRightPlaceholder')}
		/>
	</label>
	<label class="field">
		<span>{i18n.t('tract.priority')}</span>
		<input name="priorityDate" value={v('priorityDate')} placeholder="1712" />
	</label>
	<label class="field">
		<span>{i18n.t('tract.headgate')}</span>
		<input name="headgate" value={v('headgate')} />
	</label>
	<label class="field">
		<span>{i18n.t('tract.order')}</span>
		<input name="sortOrder" type="number" min="0" step="1" value={v('sortOrder')} />
		<span class="help">{i18n.t('tract.orderHelp')}</span>
	</label>
</div>
