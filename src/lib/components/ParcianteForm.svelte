<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import { fieldText } from '#lib/forms.ts';

	let {
		values = {},
		errors = {}
	}: { values?: Record<string, unknown>; errors?: Record<string, string> } = $props();
	const i18n = getI18n();
	const v = (k: string) => fieldText(values, k);
</script>

<div class="form-grid">
	<label class="field">
		<span>{i18n.t('roll.firstName')}</span>
		<input name="firstName" required autocomplete="given-name" value={v('firstName')} />
		{#if errors.firstName}<span class="error">{errors.firstName}</span>{/if}
	</label>
	<label class="field">
		<span>{i18n.t('roll.lastName')}</span>
		<input name="lastName" required autocomplete="family-name" value={v('lastName')} />
		{#if errors.lastName}<span class="error">{errors.lastName}</span>{/if}
	</label>
	<label class="field">
		<span>{i18n.t('common.phone')}</span>
		<input
			name="phone"
			type="tel"
			autocomplete="tel"
			value={v('phone')}
			placeholder="505-555-0100"
		/>
	</label>
	<label class="field">
		<span>{i18n.t('common.email')} <span class="muted">({i18n.t('common.optional')})</span></span>
		<input name="email" type="email" autocomplete="email" value={v('email')} />
	</label>
	<label class="field wide">
		<span>{i18n.t('common.address')}</span>
		<input name="address" autocomplete="street-address" value={v('address')} />
	</label>
	<label class="field">
		<span>{i18n.t('common.locale')}</span>
		<select name="locale">
			<option value="es" selected={v('locale') !== 'en'}>Español</option>
			<option value="en" selected={v('locale') === 'en'}>English</option>
		</select>
	</label>
	<label class="check" style="align-self: end; padding-bottom: 0.5rem">
		<input
			type="checkbox"
			name="smsOptIn"
			checked={values.smsOptIn === undefined
				? true
				: values.smsOptIn === true || values.smsOptIn === 'on'}
		/>
		<span>
			<strong>{i18n.t('roll.smsOptIn')}</strong><small class="muted">
				{i18n.t('roll.smsOptInHelp')}
			</small>
		</span>
	</label>
	<label class="field wide">
		<span>{i18n.t('common.notes')}</span>
		<textarea name="notes" rows="3">{v('notes')}</textarea>
	</label>
</div>
