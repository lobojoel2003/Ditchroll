<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '#lib/domain/ledger.ts';

	// Its own component, so switching income/expense never resets the rest of the form.
	const i18n = getI18n();
	let kind = $state<'income' | 'expense'>('expense');
</script>

<label class="field">
	<span>{i18n.t('ledger.kind')}</span>
	<select name="kind" bind:value={kind}>
		<option value="expense">{i18n.t('ledger.expense')}</option>
		<option value="income">{i18n.t('ledger.income')}</option>
	</select>
</label>
<label class="field">
	<span>{i18n.t('ledger.category')}</span>
	<select name="category">
		{#each kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES as c (c)}
			<option value={c}>{i18n.t(`ledger.cat.${c}` as MessageKey)}</option>
		{/each}
	</select>
</label>
