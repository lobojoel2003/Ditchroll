<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const i18n = getI18n();
	const v = $derived(form?.values ?? {});
	const e = $derived(form?.errors ?? {});
</script>

<svelte:head><title>{i18n.t('setup.title')} · Ditchroll</title></svelte:head>

<h1>{i18n.t('setup.title')}</h1>
<p class="muted">{i18n.t('setup.intro')}</p>

<form method="POST" class="stack" use:enhance>
	<fieldset>
		<legend>{i18n.t('setup.acequia')}</legend>
		<div class="form-grid">
			<label class="field wide">
				<span>{i18n.t('setup.acequiaName')}</span>
				<input name="acequiaName" required value={v.acequiaName ?? ''} placeholder="Acequia de…" />
				{#if e.acequiaName}<span class="error">{e.acequiaName}</span>{/if}
			</label>
			<label class="field">
				<span>{i18n.t('setup.county')}</span>
				<input name="county" value={v.county ?? ''} />
			</label>
			<label class="field">
				<span>{i18n.t('setup.state')}</span>
				<select name="state">
					<option value="NM" selected={v.state !== 'CO'}>New Mexico</option>
					<option value="CO" selected={v.state === 'CO'}>Colorado</option>
				</select>
			</label>
			<label class="field">
				<span>{i18n.t('setup.defaultLocale')}</span>
				<select name="defaultLocale">
					<option value="es" selected={(v.defaultLocale ?? i18n.locale) === 'es'}>Español</option>
					<option value="en" selected={(v.defaultLocale ?? i18n.locale) === 'en'}>English</option>
				</select>
			</label>
		</div>
	</fieldset>
	<fieldset>
		<legend>{i18n.t('setup.account')}</legend>
		<div class="form-grid">
			<label class="field wide">
				<span>{i18n.t('setup.yourName')}</span>
				<input name="adminName" required autocomplete="name" value={v.adminName ?? ''} />
				{#if e.adminName}<span class="error">{e.adminName}</span>{/if}
			</label>
			<label class="field">
				<span>{i18n.t('auth.username')}</span>
				<input
					name="username"
					required
					autocomplete="username"
					autocapitalize="none"
					value={v.username ?? ''}
				/>
				{#if e.username}<span class="error">{e.username}</span>{/if}
			</label>
			<label class="field">
				<span>{i18n.t('auth.password')}</span>
				<input name="password" type="password" required minlength="8" autocomplete="new-password" />
				<span class="help">{i18n.t('setup.passwordHint')}</span>
				{#if e.password}<span class="error">{e.password}</span>{/if}
			</label>
		</div>
	</fieldset>
	<button class="btn btn-primary btn-lg btn-block" type="submit">{i18n.t('setup.submit')}</button>
</form>
