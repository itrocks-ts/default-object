import type { Type }      from '@itrocks/class-type'
import { typeOf }         from '@itrocks/class-type'
import { dataSource }     from '@itrocks/storage'
import type { Entity }    from '@itrocks/storage'
import type { Default }   from './default'
import { isDefaultClass } from './default'

const placeholders = new WeakSet<object>()

export function defaultObjectOf<T extends object>(type: Type<T>): T
{
	const object = new type()
	placeholders.add(object)
	return object
}

export async function findDefaultObject<T extends object>(type: Type<T>, source = dataSource())
	: Promise<Entity<T> | undefined>
{
	if (!isDefaultClass(type)) return undefined
	return source.searchOne(type, { default: true } as Partial<T & Default>)
}

export async function resolveDefaultObjects<T extends object>(object: T, source = dataSource()): Promise<T>
{
	for (const [name, value] of Object.entries(object)) {
		if (!value || (typeof value !== 'object') || !placeholders.has(value)) continue
		Reflect.set(object, name, await findDefaultObject(typeOf(value), source))
	}
	return object
}

export { Default }              from './default'
export { isDefaultClass }       from './default'
export { DefaultObjectAction }  from './default-object-action'
export { DefaultObjectStorage } from './default-object-storage'
