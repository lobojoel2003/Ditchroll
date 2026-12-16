import { parseMoney } from '../domain/money';

/** Small, strict readers for FormData. Each returns `null` when the value is missing or invalid. */
export class Form {
	readonly errors: Record<string, string> = {};
	constructor(
		private readonly fd: FormData,
		private readonly messages: { required: string; invalid: string }
	) {}

	static async from(
		request: Request,
		messages: { required: string; invalid: string }
	): Promise<Form> {
		return new Form(await request.formData(), messages);
	}

	raw(name: string): string {
		const v = this.fd.get(name);
		return typeof v === 'string' ? v : '';
	}

	all(name: string): string[] {
		return this.fd.getAll(name).filter((v): v is string => typeof v === 'string');
	}

	text(name: string, opts: { required?: boolean; max?: number } = {}): string {
		const v = this.raw(name)
			.trim()
			.slice(0, opts.max ?? 2000);
		if (opts.required && !v) this.errors[name] = this.messages.required;
		return v;
	}

	longText(name: string, max = 20_000): string {
		return this.raw(name).replace(/\r\n/g, '\n').trim().slice(0, max);
	}

	bool(name: string): boolean {
		const v = this.raw(name);
		return v === 'on' || v === 'true' || v === '1';
	}

	int(
		name: string,
		opts: { required?: boolean; min?: number; max?: number; fallback?: number } = {}
	): number {
		const v = this.raw(name).trim();
		if (!v) {
			if (opts.required) this.errors[name] = this.messages.required;
			return opts.fallback ?? 0;
		}
		const n = Number(v);
		if (
			!Number.isInteger(n) ||
			(opts.min !== undefined && n < opts.min) ||
			(opts.max !== undefined && n > opts.max)
		) {
			this.errors[name] = this.messages.invalid;
			return opts.fallback ?? 0;
		}
		return n;
	}

	optionalInt(name: string): number | null {
		const v = this.raw(name).trim();
		if (!v) return null;
		const n = Number(v);
		return Number.isInteger(n) ? n : null;
	}

	float(
		name: string,
		opts: { required?: boolean; min?: number; max?: number; fallback?: number } = {}
	): number {
		const v = this.raw(name).trim().replace(',', '.');
		if (!v) {
			if (opts.required) this.errors[name] = this.messages.required;
			return opts.fallback ?? 0;
		}
		const n = Number(v);
		if (
			!Number.isFinite(n) ||
			(opts.min !== undefined && n < opts.min) ||
			(opts.max !== undefined && n > opts.max)
		) {
			this.errors[name] = this.messages.invalid;
			return opts.fallback ?? 0;
		}
		return n;
	}

	money(name: string, opts: { required?: boolean; positive?: boolean } = {}): number | null {
		const v = this.raw(name);
		if (!v.trim()) {
			if (opts.required) this.errors[name] = this.messages.required;
			return null;
		}
		const cents = parseMoney(v);
		if (cents === null || (opts.positive && cents <= 0)) {
			this.errors[name] = this.messages.invalid;
			return null;
		}
		return cents;
	}

	date(name: string, opts: { required?: boolean } = {}): string | null {
		const v = this.raw(name).trim();
		if (!v) {
			if (opts.required) this.errors[name] = this.messages.required;
			return null;
		}
		if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) {
			this.errors[name] = this.messages.invalid;
			return null;
		}
		return v;
	}

	time(name: string, fallback = '00:00'): string {
		const v = this.raw(name).trim();
		return /^\d{2}:\d{2}$/.test(v) ? v : fallback;
	}

	oneOf<T extends string>(name: string, options: readonly T[], fallback: T): T {
		const v = this.raw(name);
		return (options as readonly string[]).includes(v) ? (v as T) : fallback;
	}

	get ok(): boolean {
		return Object.keys(this.errors).length === 0;
	}

	/** The submitted values, to refill the form after a failed submit. */
	values(): Record<string, string> {
		const out: Record<string, string> = {};
		for (const [k, v] of this.fd.entries())
			if (typeof v === 'string' && k !== 'password') out[k] = v;
		return out;
	}
}

export function formMessages(t: (key: 'common.required' | 'common.invalid') => string) {
	return { required: t('common.required'), invalid: t('common.invalid') };
}
