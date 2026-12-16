<script lang="ts">
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import type { MessageKey } from '#lib/i18n/index.ts';

	let {
		officers,
		votes,
		prefix = 'vote'
	}: {
		officers: { id: number; name: string }[];
		votes: Record<string, string>;
		prefix?: string;
	} = $props();
	const i18n = getI18n();
	const options = ['yes', 'no', 'abstain', 'absent'] as const;
	const uid = Math.random().toString(36).slice(2, 8);
</script>

<div class="votes">
	{#each officers as o (o.id)}
		<fieldset class="vote">
			<legend>{o.name}</legend>
			<div class="seg">
				{#each options as opt (opt)}
					<label class="opt {opt}">
						<input
							type="radio"
							name="{prefix}_{o.id}"
							value={opt}
							checked={(votes[String(o.id)] ?? 'absent') === opt}
							id="{uid}-{o.id}-{opt}"
						/>
						<span>{i18n.t(`meetings.vote.${opt}` as MessageKey)}</span>
					</label>
				{/each}
			</div>
		</fieldset>
	{/each}
</div>

<style>
	.votes {
		display: grid;
		gap: 0.5rem;
	}

	.vote {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		border: 0;
		padding: 0;
	}

	.vote legend {
		float: left;
		font-family: var(--font);
		font-size: 0.92rem;
		font-weight: 600;
		padding: 0;
	}

	.seg {
		display: inline-flex;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		overflow: hidden;
	}

	.opt {
		position: relative;
	}

	.opt input {
		position: absolute;
		opacity: 0;
		inset: 0;
	}

	.opt span {
		display: block;
		padding: 0.3rem 0.7rem;
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		color: var(--ink-2);
	}

	.opt + .opt span {
		border-left: 1px solid var(--line);
	}

	.opt input:checked + span {
		color: #fff;
		background: var(--muted);
	}

	.opt.yes input:checked + span {
		background: var(--sage);
	}

	.opt.no input:checked + span {
		background: var(--danger);
	}

	.opt.abstain input:checked + span {
		background: var(--chamisa);
	}

	.opt input:focus-visible + span {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}
</style>
