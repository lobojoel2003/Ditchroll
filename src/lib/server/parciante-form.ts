import type { Form } from './forms';
import type { ParcianteInput } from './services/roll';

export function parseParciante(f: Form): ParcianteInput {
	return {
		firstName: f.text('firstName', { required: true, max: 100 }),
		lastName: f.text('lastName', { required: true, max: 100 }),
		phone: f.text('phone', { max: 40 }),
		email: f.text('email', { max: 200 }),
		address: f.text('address', { max: 300 }),
		locale: f.oneOf('locale', ['es', 'en'] as const, 'es'),
		smsOptIn: f.bool('smsOptIn'),
		notes: f.longText('notes', 4000)
	};
}
