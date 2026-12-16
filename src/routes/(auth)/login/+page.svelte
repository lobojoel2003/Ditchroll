<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import Flash from '#lib/components/Flash.svelte';
	import LogIn from '@lucide/svelte/icons/log-in';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
</script>

<svelte:head><title>{i18n.t('auth.signIn')} · Ditchroll</title></svelte:head>

<h1>{i18n.t('auth.signInTitle', { acequia: data.acequiaName })}</h1>

<div class="stack">
	{#if data.signedOut}<div class="alert info" role="status">{i18n.t('auth.signedOut')}</div>{/if}
	<Flash {form} />
	{#if data.demo}
		<div class="alert warning">
			{i18n.t('auth.demoHint', { user: data.demo.user, password: data.demo.password })}
		</div>
	{/if}

	<form method="POST" class="stack" use:enhance>
		<label class="field">
			<span>{i18n.t('auth.username')}</span>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				name="username"
				autocomplete="username"
				autocapitalize="none"
				required
				value={form?.username ?? ''}
				autofocus
			/>
		</label>
		<label class="field">
			<span>{i18n.t('auth.password')}</span>
			<input name="password" type="password" autocomplete="current-password" required />
		</label>
		<button class="btn btn-primary btn-lg btn-block" type="submit">
			<LogIn size={18} />
			{i18n.t('auth.signIn')}
		</button>
	</form>
</div>
