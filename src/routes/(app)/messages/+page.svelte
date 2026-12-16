<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Send from '@lucide/svelte/icons/send';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	let es = $state('');
	let en = $state('');
	const tone: Record<string, string> = { queued: 'chamisa', sent: 'sage', failed: 'danger' };
</script>

<svelte:head><title>{i18n.t('nav.messages')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.governance')}
		title={i18n.t('messages.title')}
		subtitle={i18n.t('messages.subtitle')}
	/>
	<div class="stack">
		<Flash {form} />
		{#if data.provider.delivers}
			<div class="alert info small">
				{i18n.t('messages.provider', { provider: data.provider.name })}
			</div>
		{:else}
			<div class="alert warning small">{i18n.t('messages.providerNone')}</div>
		{/if}
		<div class="split">
			<section class="card card-flush">
				<div class="card-header">
					<h2><MessageSquare size={20} /> {i18n.t('messages.outbox')}</h2>
				</div>
				{#if data.outbox.length}
					<div class="table-wrap" style="margin-top: 0.8rem">
						<table>
							<thead>
								<tr>
									<th>{i18n.t('messages.to')}</th><th>{i18n.t('messages.body')}</th><th>
										{i18n.t('common.status')}
									</th>
								</tr>
							</thead>
							<tbody>
								{#each data.outbox as m (m.id)}
									<tr>
										<td class="nowrap">
											<strong>{m.firstName ? `${m.firstName} ${m.lastName}` : m.to}</strong>
											<div class="small muted mono">{m.to}</div>
											<div class="small muted">{i18n.dateTime(m.createdAt)}</div>
										</td>
										<td class="small">
											{m.body}
											<div class="muted">{i18n.t(`messages.kind.${m.kind}` as MessageKey)}</div>
										</td>
										<td>
											<span class="badge {tone[m.status]}">
												{i18n.t(`messages.status.${m.status}` as MessageKey)}
											</span>{#if m.error}<div class="small muted">{m.error}</div>{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<Empty message={i18n.t('messages.empty')}>
						{#snippet icon()}<MessageSquare size={40} />{/snippet}
					</Empty>
				{/if}
			</section>
			<div class="stack">
				<section class="card">
					<div class="card-header"><h2><Send size={20} /> {i18n.t('messages.compose')}</h2></div>
					<form
						method="POST"
						action="?/broadcast"
						use:enhance={() =>
							async ({ update, result }) => {
								await update({ reset: false });
								if (result.type === 'success') {
									es = '';
									en = '';
								}
							}}
						class="stack"
					>
						<label class="field">
							<span>{i18n.t('messages.bodyEs')}</span><textarea
								name="es"
								rows="3"
								maxlength="640"
								bind:value={es}></textarea><span class="help">{es.length}/160</span>
						</label>
						<label class="field">
							<span>{i18n.t('messages.bodyEn')}</span><textarea
								name="en"
								rows="3"
								maxlength="640"
								bind:value={en}></textarea><span class="help">
								{en.length}/160 · {i18n.t('messages.bodyHelp')}
							</span>
						</label>
						<div>
							<button class="btn btn-primary" type="submit" disabled={!es && !en}>
								<Send size={18} />
								{i18n.t('messages.send', { count: data.audience })}
							</button>
						</div>
					</form>
				</section>
				<section class="card">
					<div class="card-header"><h2>{i18n.t('messages.test')}</h2></div>
					<form method="POST" action="?/test" use:enhance class="row">
						<label class="field" style="flex: 1">
							<span class="sr-only">{i18n.t('messages.testTo')}</span><input
								name="to"
								type="tel"
								placeholder={i18n.t('messages.testTo')}
								required
							/>
						</label>
						<button class="btn" type="submit">{i18n.t('messages.test')}</button>
					</form>
				</section>
			</div>
		</div>
	</div>
</div>
