<script lang="ts">
	import { enhance } from '$app/forms';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Flash from '#lib/components/Flash.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import AssetFields from '#lib/components/AssetFields.svelte';
	import Archive from '@lucide/svelte/icons/archive';
	import Plus from '@lucide/svelte/icons/plus';
	import FileDown from '@lucide/svelte/icons/file-down';
	import Pencil from '@lucide/svelte/icons/pencil';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const canWrite = $derived(data.perms.includes('assets.write'));
	const total = $derived(data.assets.reduce((a, x) => a + (x.costCents ?? 0), 0));
	const tone: Record<string, string> = {
		good: 'sage',
		fair: 'chamisa',
		poor: 'adobe',
		needs_repair: 'danger'
	};
</script>

<svelte:head><title>{i18n.t('nav.assets')} · {data.acequiaName}</title></svelte:head>

<div class="page">
	<PageHeader
		eyebrow={i18n.t('nav.governance')}
		title={i18n.t('assets.title')}
		subtitle={i18n.t('assets.subtitle')}
	>
		{#snippet actions()}
			{#if data.perms.includes('money.read')}<a class="btn" href="/reports/assets.csv">
					<FileDown size={18} /> CSV
				</a>{/if}
		{/snippet}
	</PageHeader>
	<div class="stack">
		<Flash {form} />
		<div class="split">
			<section class="card card-flush">
				<div class="card-header">
					<h2><Archive size={20} /> {i18n.t('assets.title')}</h2>
					<span class="small muted">
						{i18n.t('assets.totalValue')}: <strong>{i18n.money(total)}</strong>
					</span>
				</div>
				{#if data.assets.length}
					<div class="table-wrap" style="margin-top: 0.8rem">
						<table>
							<thead>
								<tr>
									<th>{i18n.t('common.name')}</th><th>{i18n.t('assets.category')}</th><th>
										{i18n.t('assets.acquiredOn')}
									</th><th class="num">{i18n.t('assets.cost')}</th><th>
										{i18n.t('assets.condition')}
									</th>
								</tr>
							</thead>
							<tbody>
								{#each data.assets as a (a.id)}
									<tr>
										<td>
											<strong>{a.name}</strong>
											<div class="small muted">{a.location}{a.notes ? ` · ${a.notes}` : ''}</div>
											{#if canWrite}
												<details class="disclosure small">
													<summary><Pencil size={14} /> {i18n.t('common.edit')}</summary>
													<form
														method="POST"
														action="?/update"
														use:enhance
														style="margin-top: 0.6rem"
													>
														<input type="hidden" name="id" value={a.id} />
														<AssetFields values={a} />
														<div class="form-actions">
															<button class="btn btn-sm btn-primary" type="submit">
																{i18n.t('common.save')}
															</button>
														</div>
													</form>
													<ConfirmButton
														action="?/delete"
														message={i18n.t('common.confirmDelete')}
														fields={{ id: a.id }}
													>
														{i18n.t('common.delete')}
													</ConfirmButton>
												</details>
											{/if}
										</td>
										<td class="small">{i18n.t(`assets.cat.${a.category}` as MessageKey)}</td>
										<td class="nowrap small">{a.acquiredOn ? i18n.date(a.acquiredOn) : '—'}</td>
										<td class="num">{a.costCents !== null ? i18n.money(a.costCents) : '—'}</td>
										<td>
											<span class="badge {tone[a.condition]}">
												{i18n.t(`assets.cond.${a.condition}` as MessageKey)}
											</span>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<Empty message={i18n.t('assets.empty')}>
						{#snippet icon()}<Archive size={40} />{/snippet}
					</Empty>
				{/if}
			</section>
			{#if canWrite}
				<section class="card">
					<div class="card-header"><h2><Plus size={20} /> {i18n.t('assets.new')}</h2></div>
					<form method="POST" action="?/create" use:enhance>
						<AssetFields values={form && 'values' in form ? form.values : {}} />
						<div class="form-actions">
							<button class="btn btn-primary" type="submit">{i18n.t('common.save')}</button>
						</div>
					</form>
				</section>
			{/if}
		</div>
	</div>
</div>
