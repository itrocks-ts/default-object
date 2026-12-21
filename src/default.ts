import type { ObjectOrType } from '@itrocks/class-type'
import { typeOf }            from '@itrocks/class-type'
import { usesOf }            from '@itrocks/uses'

export class Default
{

	default = false

}

export function isDefaultClass(target: ObjectOrType): boolean
{
	const visited = new Set<object>()
	function check(type: ObjectOrType): boolean
	{
		if (type === Default) return true
		if (!type || visited.has(type)) return false
		visited.add(type)
		if (usesOf(type).some(check)) return true
		const parent = Object.getPrototypeOf(type)
		return !!parent?.prototype && check(parent)
	}
	return check(typeOf(target))
}
