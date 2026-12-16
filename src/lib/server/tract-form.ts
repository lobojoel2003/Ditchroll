import type { Form } from './forms';
import type { TractInput } from './services/roll';

export function parseTract(f: Form): TractInput {
	return {
		name: f.text('name', { required: true, max: 200 }),
		acres: f.float('acres', { min: 0, max: 100_000 }),
		shares: f.float('shares', { min: 0, max: 100_000 }),
		waterRightFile: f.text('waterRightFile', { max: 100 }),
		priorityDate: f.text('priorityDate', { max: 40 }),
		headgate: f.text('headgate', { max: 100 }),
		sortOrder: f.int('sortOrder', { min: 0, max: 1_000_000 }),
		notes: f.longText('notes', 2000),
		// The edit form sends `hasActive` so an unticked box can mark a tract inactive.
		active: f.raw('hasActive') ? f.bool('active') : true
	};
}
