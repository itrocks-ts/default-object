import { Default }         from '../cjs/default-object'
import { defaultObjectOf } from '../cjs/default-object'

class Priority extends Default
{

	name = ''

}

class Ticket
{

	priority = defaultObjectOf(Priority)

}

const ticket = new Ticket()
const priority: Priority = ticket.priority
priority.default = true
priority.name = 'Normal'
// @ts-expect-error The reference keeps its inferred business type.
ticket.priority = 12
// @ts-expect-error The flag keeps its boolean type.
priority.default = 'yes'
