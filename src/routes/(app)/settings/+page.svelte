<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import { UNIT_MODES } from '#lib/domain/obligations.ts';
	import { OFFICER_TITLES } from '#lib/domain/ledger.ts';
	import { ROLES } from '#lib/domain/roles.ts';
	import { centsToInput } from '#lib/domain/money.ts';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import Plus from '@lucide/svelte/icons/plus';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const s = $derived(data.settings);
	const errors = $derived((form && 'errors' in form ? form.errors : {}) as Record<string, string>);
	const months = $derived(
		Array.from({ length: 12 }, (_, n) => ({
			n: n + 1,
			label: new Intl.DateTimeFormat(i18n.intl, { month: 'long', timeZone: 'UTC' }).format(
				new Date(Date.UTC(2024, n, 15))
			)
		}))
	);
</script>

<svelte:head><title>{i18n.t('nav.settings')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader title={i18n.t('settings.title')} />
	<div class="stack">
		<Flash {form} />
		<form
			method="POST"
			action="?/save"
			use:enhance={() =>
				async ({ update }) =>
					update({ reset: false })}
			class="stack"
		>
			<div class="grid grid-2">
				<fieldset class="card">
					<legend>{i18n.t('settings.acequia')}</legend>
					<div class="form-grid">
						<label class="field wide">
							<span>{i18n.t('setup.acequiaName')}</span><input
								name="acequiaName"
								required
								value={s.acequiaName}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('setup.county')}</span><input name="county" value={s.county} />
						</label>
						<label class="field">
							<span>{i18n.t('setup.state')}</span><select name="state">
								<option value="NM" selected={s.state === 'NM'}>New Mexico</option><option
									value="CO"
									selected={s.state === 'CO'}
								>
									Colorado
								</option>
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('settings.timezone')}</span><select name="timezone">
								{#each data.timezones as tz (tz)}<option value={tz} selected={s.timezone === tz}>
										{tz}
									</option>{/each}
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('setup.defaultLocale')}</span><select name="defaultLocale">
								<option value="es" selected={s.defaultLocale === 'es'}>Español</option><option
									value="en"
									selected={s.defaultLocale === 'en'}
								>
									English
								</option>
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('settings.fiscalStart')}</span><select name="fiscalYearStartMonth">
								{#each months as m (m.n)}<option
										value={m.n}
										selected={s.fiscalYearStartMonth === m.n}
									>
										{m.label}
									</option>{/each}
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('settings.smsSignature')}</span><input
								name="smsSignature"
								maxlength="60"
								value={s.smsSignature}
							/>
						</label>
					</div>
				</fieldset>

				<fieldset class="card">
					<legend>{i18n.t('settings.bylaws')}</legend>
					<p class="small muted">{i18n.t('settings.bylawsHelp')}</p>
					<div class="form-grid">
						<label class="field">
							<span>{i18n.t('settings.duesMode')}</span><select name="duesMode">
								{#each UNIT_MODES as m (m)}<option value={m} selected={s.duesMode === m}>
										{i18n.t(`unit.${m}` as MessageKey)}
									</option>{/each}
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('settings.duesRate')}</span><input
								name="duesRate"
								inputmode="decimal"
								value={centsToInput(s.duesRateCents)}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('settings.duesBase')}</span><input
								name="duesBase"
								inputmode="decimal"
								value={centsToInput(s.duesBaseCents)}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('settings.laborMode')}</span><select name="laborMode">
								{#each UNIT_MODES as m (m)}<option value={m} selected={s.laborMode === m}>
										{i18n.t(`unit.${m}` as MessageKey)}
									</option>{/each}
							</select>
						</label>
						<label class="field">
							<span>{i18n.t('settings.laborRate')}</span><input
								name="laborRate"
								type="number"
								step="0.05"
								min="0"
								value={s.laborRate}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('settings.laborMinimum')}</span><input
								name="laborMinimum"
								type="number"
								min="0"
								value={s.laborMinimum}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('settings.fine')}</span><input
								name="fine"
								inputmode="decimal"
								value={centsToInput(s.fineCentsPerPeon)}
							/>
						</label>
					</div>
				</fieldset>

				<fieldset class="card">
					<legend>{i18n.t('settings.turns')}</legend>
					<div class="form-grid">
						<label class="field wide">
							<span>{i18n.t('settings.leadMinutes')}</span><input
								name="turnLeadMinutes"
								type="number"
								min="0"
								value={s.turnLeadMinutes}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('settings.minTurn')}</span><input
								name="turnMinMinutes"
								type="number"
								min="0"
								value={s.turnMinMinutes}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('settings.rounding')}</span><input
								name="turnRoundingMinutes"
								type="number"
								min="1"
								max="60"
								value={s.turnRoundingMinutes}
							/>
						</label>
					</div>
				</fieldset>

				<fieldset class="card">
					<legend>{i18n.t('settings.compliance')}</legend>
					<div class="form-grid">
						<label class="field">
							<span>{i18n.t('settings.tier1')}</span><input
								name="tier1"
								inputmode="decimal"
								value={centsToInput(s.auditorTier1MaxCents)}
							/>
						</label>
						<label class="field">
							<span>{i18n.t('settings.tier2')}</span><input
								name="tier2"
								inputmode="decimal"
								value={centsToInput(s.auditorTier2MaxCents)}
							/>{#if errors.tier2}<span class="error">{errors.tier2}</span>{/if}
						</label>
						<label class="field wide">
							<span>{i18n.t('settings.holidays')}</span><textarea name="holidays" rows="3"
								>{s.holidays}</textarea
							><span class="help">{i18n.t('settings.holidaysHelp')}</span>
						</label>
					</div>
				</fieldset>
			</div>
			<div>
				<button class="btn btn-primary btn-lg" type="submit">{i18n.t('common.save')}</button>
			</div>
		</form>

		<div class="grid grid-2">
			<section class="card">
				<div class="card-header"><h2>{i18n.t('settings.officers')}</h2></div>
				<p class="small muted">{i18n.t('settings.officersHelp')}</p>
				<ul class="list">
					{#each data.officers as o (o.id)}
						<li>
							<form method="POST" action="?/updateOfficer" use:enhance class="officer">
								<input type="hidden" name="id" value={o.id} />
								<input name="name" value={o.name} aria-label={i18n.t('common.name')} />
								<select name="title" aria-label={i18n.t('settings.officerTitle')}>
									{#each OFFICER_TITLES as tt (tt)}<option value={tt} selected={o.title === tt}>
											{i18n.t(`office.${tt}` as MessageKey)}
										</option>{/each}
								</select>
								<input
									name="termEnd"
									type="date"
									value={o.termEnd ?? ''}
									aria-label={i18n.t('settings.termEnd')}
								/>
								<label class="check small">
									<input type="checkbox" name="active" checked={o.active} /><span>
										{i18n.t('common.active')}
									</span>
								</label>
								<button class="btn btn-sm" type="submit">{i18n.t('common.save')}</button>
							</form>
						</li>
					{/each}
				</ul>
				<form method="POST" action="?/addOfficer" use:enhance class="officer add">
					<input
						name="name"
						required
						placeholder={i18n.t('common.name')}
						aria-label={i18n.t('common.name')}
					/>
					<select name="title" aria-label={i18n.t('settings.officerTitle')}>
						{#each OFFICER_TITLES as tt (tt)}<option value={tt}>
								{i18n.t(`office.${tt}` as MessageKey)}
							</option>{/each}
					</select>
					<input name="termEnd" type="date" aria-label={i18n.t('settings.termEnd')} />
					<button class="btn btn-sm btn-primary" type="submit">
						<Plus size={16} />
						{i18n.t('settings.addOfficer')}
					</button>
				</form>
			</section>

			<section class="card">
				<div class="card-header"><h2>{i18n.t('settings.users')}</h2></div>
				<p class="small muted">{i18n.t('settings.usersHelp')}</p>
				<ul class="list">
					{#each data.users as u (u.id)}
						<li>
							<form
								method="POST"
								action="?/updateUser"
								use:enhance={() =>
									async ({ update }) =>
										update({ reset: true })}
								class="officer"
							>
								<input type="hidden" name="id" value={u.id} />
								<span class="who">
									<strong>{u.name}</strong><small class="muted mono">{u.username}</small>
								</span>
								<select
									name="role"
									disabled={u.id === data.me}
									aria-label={i18n.t('settings.role')}
								>
									{#each ROLES as r (r)}<option value={r} selected={u.role === r}>
											{i18n.t(`role.${r}` as MessageKey)}
										</option>{/each}
								</select>
								<input
									name="password"
									type="password"
									placeholder={i18n.t('settings.resetPassword')}
									autocomplete="new-password"
									aria-label={i18n.t('settings.resetPassword')}
								/>
								<label class="check small">
									<input
										type="checkbox"
										name="active"
										checked={u.active}
										disabled={u.id === data.me}
									/><span>{i18n.t('common.active')}</span>
								</label>
								{#if u.id === data.me}<input type="hidden" name="active" value="on" />{/if}
								<button class="btn btn-sm" type="submit">{i18n.t('common.save')}</button>
							</form>
						</li>
					{/each}
				</ul>
				<form method="POST" action="?/addUser" use:enhance class="officer add">
					<input
						name="name"
						required
						placeholder={i18n.t('common.name')}
						aria-label={i18n.t('common.name')}
					/>
					<input
						name="username"
						required
						placeholder={i18n.t('auth.username')}
						autocapitalize="none"
						aria-label={i18n.t('auth.username')}
					/>
					<input
						name="password"
						type="password"
						required
						minlength="8"
						placeholder={i18n.t('auth.password')}
						autocomplete="new-password"
						aria-label={i18n.t('auth.password')}
					/>
					<select name="role" aria-label={i18n.t('settings.role')}>
						{#each ROLES as r (r)}<option value={r} selected={r === 'mayordomo'}>
								{i18n.t(`role.${r}` as MessageKey)}
							</option>{/each}
					</select>
					<button class="btn btn-sm btn-primary" type="submit">
						<UserPlus size={16} />
						{i18n.t('settings.addUser')}
					</button>
				</form>
			</section>
		</div>
	</div>
</div>

<style>
	fieldset.card {
		padding-top: 0.5rem;
	}

	.officer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
		width: 100%;
	}

	.officer > input,
	.officer > select {
		flex: 1 1 140px;
		width: auto;
	}

	.officer.add {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px dashed var(--line-strong);
	}

	.who {
		display: grid;
		flex: 1 1 140px;
	}
</style>
