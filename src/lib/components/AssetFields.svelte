<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import { fieldText } from '#lib/forms.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import { ASSET_CATEGORIES, ASSET_CONDITIONS } from '#lib/domain/ledger.ts';
	import { centsToInput } from '#lib/domain/money.ts';

	let { values = {} }: { values?: Record<string, unknown> } = $props();
	const i18n = getI18n();
	const v = (k: string) => fieldText(values, k);
	const cost = $derived(
		values.cost !== undefined
			? v('cost')
			: typeof values.costCents === 'number'
				? centsToInput(values.costCents)
				: ''
	);
</script>

<div class="form-grid">
	<label class="field wide">
		<span>{i18n.t('common.name')}</span><input name="name" required value={v('name')} />
	</label>
	<label class="field">
		<span>{i18n.t('assets.category')}</span>
		<select name="category">
			{#each ASSET_CATEGORIES as c (c)}<option value={c} selected={v('category') === c}>
					{i18n.t(`assets.cat.${c}` as MessageKey)}
				</option>{/each}
		</select>
	</label>
	<label class="field">
		<span>{i18n.t('assets.condition')}</span>
		<select name="condition">
			{#each ASSET_CONDITIONS as c (c)}<option value={c} selected={v('condition') === c}>
					{i18n.t(`assets.cond.${c}` as MessageKey)}
				</option>{/each}
		</select>
	</label>
	<label class="field">
		<span>{i18n.t('common.location')}</span><input name="location" value={v('location')} />
	</label>
	<label class="field">
		<span>{i18n.t('assets.acquiredOn')}</span><input
			name="acquiredOn"
			type="date"
			value={v('acquiredOn')}
		/>
	</label>
	<label class="field">
		<span>{i18n.t('assets.cost')}</span><input
			name="cost"
			inputmode="decimal"
			placeholder="0.00"
			value={cost}
		/>
	</label>
	<label class="field wide">
		<span>{i18n.t('common.notes')}</span><textarea name="notes" rows="2">{v('notes')}</textarea>
	</label>
</div>
