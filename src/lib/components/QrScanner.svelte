<script lang="ts">
	import { onDestroy } from 'svelte';
	import { getI18n } from '#lib/i18n/context.svelte.ts';
	import Camera from '@lucide/svelte/icons/camera';
	import X from '@lucide/svelte/icons/x';

	let { onscan }: { onscan: (text: string) => void } = $props();
	const i18n = getI18n();

	let video: HTMLVideoElement | undefined = $state();
	let active = $state(false);
	let failed = $state(false);
	let stream: MediaStream | null = null;
	let frame = 0;
	let last = '';
	let lastAt = 0;

	interface Detector {
		detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
	}

	async function start() {
		failed = false;
		try {
			stream = await navigator.mediaDevices.getUserMedia({
				video: { facingMode: 'environment' },
				audio: false
			});
		} catch {
			failed = true;
			return;
		}
		active = true;
		await Promise.resolve();
		if (!video) return;
		video.srcObject = stream;
		await video.play().catch(() => {});

		const BD = (
			globalThis as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }
		).BarcodeDetector;
		const detector = BD ? new BD({ formats: ['qr_code'] }) : null;
		const jsQR = detector ? null : (await import('jsqr')).default;
		const canvas = document.createElement('canvas');
		const ctx = canvas.getContext('2d', { willReadFrequently: true });

		const emit = (text: string) => {
			const now = Date.now();
			if (text === last && now - lastAt < 3000) return;
			last = text;
			lastAt = now;
			navigator.vibrate?.(60);
			onscan(text);
		};

		const loop = async () => {
			if (!active || !video) return;
			if (video.readyState >= 2) {
				try {
					if (detector) {
						const codes = await detector.detect(video);
						if (codes[0]?.rawValue) emit(codes[0].rawValue);
					} else if (jsQR && ctx) {
						const w = video.videoWidth;
						const h = video.videoHeight;
						const scale = Math.min(1, 640 / Math.max(w, h));
						canvas.width = Math.round(w * scale);
						canvas.height = Math.round(h * scale);
						ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
						const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
						const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
						if (code?.data) emit(code.data);
					}
				} catch {
					/* a bad frame; keep going */
				}
			}
			frame = requestAnimationFrame(() => void loop());
		};
		frame = requestAnimationFrame(() => void loop());
	}

	function stop() {
		active = false;
		cancelAnimationFrame(frame);
		stream?.getTracks().forEach((t) => t.stop());
		stream = null;
	}

	onDestroy(stop);
</script>

{#if active}
	<div class="viewer">
		<video bind:this={video} playsinline muted></video>
		<div class="frame" aria-hidden="true"></div>
		<button class="btn btn-sm stop" onclick={stop}>
			<X size={16} />
			{i18n.t('field.stopScan')}
		</button>
	</div>
	<p class="small muted">{i18n.t('field.scanHelp')}</p>
{:else}
	<button class="btn btn-accent btn-lg btn-block" onclick={start}>
		<Camera size={20} />
		{i18n.t('field.scan')}
	</button>
	{#if failed}<p class="alert warning small" style="margin-top: 0.6rem">
			{i18n.t('field.noCamera')}
		</p>{/if}
{/if}

<style>
	.viewer {
		position: relative;
		border-radius: var(--radius);
		overflow: hidden;
		background: #000;
		aspect-ratio: 4 / 3;
	}

	video {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}

	.frame {
		position: absolute;
		inset: 18%;
		border: 3px solid rgb(255 255 255 / 0.85);
		border-radius: 18px;
		box-shadow: 0 0 0 999px rgb(0 0 0 / 0.35);
	}

	.stop {
		position: absolute;
		right: 0.6rem;
		top: 0.6rem;
	}
</style>
