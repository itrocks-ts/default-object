import type { Type }             from '@itrocks/class-type'
import { typeOf }                from '@itrocks/class-type'
import type { DataSource }       from '@itrocks/storage'
import type { Entity }           from '@itrocks/storage'
import type { MayEntity }        from '@itrocks/storage'
import { Super }                 from '@itrocks/uses'
import type { Default }          from './default'
import { isDefaultClass }        from './default'
import { resolveDefaultObjects } from './default-object'

interface DefaultSource extends DataSource
{
	readonly inTransaction: boolean
	onRollback(undo: () => void): void
	transaction<T>(work: () => Promise<T>): Promise<T>
	withTableLock<T>(type: Type, work: () => Promise<T>): Promise<T>
}

export class DefaultObjectStorage
{

	async save<T extends object>(this: DataSource, object: MayEntity<T>): Promise<Entity<T>>
	{
		if (!this.isObjectConnected(object)) {
			await resolveDefaultObjects(object, this)
		}
		const previous = Super<DataSource>(this, DefaultObjectStorage).save<T>
		const save = () => previous.call(this, object)
		if (!isDefaultClass(object) || !(object as T & Default).default) return save()
		const source = this as DefaultSource
		if (
			(typeof source.transaction !== 'function') || (typeof source.withTableLock !== 'function')
			|| (typeof source.onRollback !== 'function')
		) {
			throw new TypeError('Saving a default object requires a transactional data source with table locks')
		}
		const type = typeOf(object) as Type<T & Default>
		return source.withTableLock(type, async () => {
			if (!source.inTransaction) {
				await source.readAll(type)
			}
			return source.transaction(async () => {
				const defaults = await source.search(type, { default: true } as Partial<T & Default>)
				for (const other of defaults) {
					if (String(other.id) === String((object as Entity).id)) continue
					source.onRollback(() => { other.default = true })
					other.default = false
					await source.save(other)
				}
				return save()
			})
		})
	}

}
