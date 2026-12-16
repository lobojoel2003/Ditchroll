<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import { daysBetween } from '#lib/domain/dates.ts';
	import type { DeadlineState } from '#lib/domain/compliance.ts';

	let { due, today, state }: { due: string; today: string; state: DeadlineState } = $props();
	const i18n = getI18n();
	const tone = $derived(
		state === 'overdue' || state === 'due'
			? 'danger'
			: state === 'soon'
				? 'chamisa'
				: state === 'done'
					? 'sage'
					: 'water'
	);
	const left = $derived(daysBetween(today, due));
	const text = $derived(
		state === 'done'
			? i18n.t('common.done')
			: left === -1
				? i18n.t('common.overdueByOne')
				: left < 0
					? i18n.t('common.overdueBy', { count: -left })
					: left === 0
						? i18n.t('common.dueToday')
						: left === 1
							? i18n.t('common.dayLeft')
							: i18n.t('common.daysLeft', { count: left })
	);
</script>

<span class="badge {tone}" title={i18n.date(due)}>{text}</span>
