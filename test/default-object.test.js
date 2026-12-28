const assert = require('node:assert/strict')
const { test } = require('node:test')
const storage = require('@itrocks/storage')
const { Uses } = require('@itrocks/uses')
const {
	Default, DefaultObjectAction, DefaultObjectStorage, defaultObjectOf, findDefaultObject,
	isDefaultClass, resolveDefaultObjects
} = require('../cjs/default-object')

let currentSource
storage.dataSource = () => currentSource

class Priority extends Default
{

	name = ''

}

class Ticket
{

	priority = defaultObjectOf(Priority)

}

class MemoryStorage extends storage.DataSource
{

	inTransaction = false
	rows = new Map()
	undos = []

	async persist(object)
	{
		if (object.name === 'Fail') throw new Error('Write failed')
		const type = object.constructor
		const rows = this.rows.get(type) ?? []
		if (!object.id) object.id = rows.length + 1
		if (!rows.includes(object)) rows.push(object)
		this.rows.set(type, rows)
		return object
	}

	onRollback(undo)
	{
		this.undos.push(undo)
	}

	async search(type, criteria)
	{
		return (this.rows.get(type) ?? []).filter(row => !criteria || Object.entries(criteria).every(
			([name, value]) => row[name] === value
		))
	}

	async transaction(work)
	{
		if (this.inTransaction) return work()
		this.inTransaction = true
		this.undos = []
		try {
			return await work()
		}
		catch (error) {
			for (const undo of this.undos.reverse()) undo()
			throw error
		}
		finally {
			this.inTransaction = false
			this.undos = []
		}
	}

	async withTableLock(type, work)
	{
		return work()
	}

}

function source()
{
	const Composed = Uses(DefaultObjectStorage)(MemoryStorage)
	currentSource = new Composed()
	return currentSource
}

test('marks inferred references synchronously and resolves only those declarations', async () => {
	const db = source()
	const normal = Object.assign(new Priority(), { default: true, name: 'Normal' })
	await db.save(normal)
	assert.equal(await findDefaultObject(Priority, db), normal)
	const ticket = new Ticket()
	assert.ok(ticket.priority instanceof Priority)
	assert.notEqual(ticket.priority, normal)
	await resolveDefaultObjects(ticket, db)
	assert.equal(ticket.priority, normal)
	const explicit = new Priority()
	const another = { empty: undefined, priority: explicit }
	await resolveDefaultObjects(another, db)
	assert.equal(another.empty, undefined)
	assert.equal(another.priority, explicit)
})

test('leaves a marked reference undefined when no default is stored', async () => {
	const db = source()
	const ticket = new Ticket()
	await resolveDefaultObjects(ticket, db)
	assert.equal(ticket.priority, undefined)
})

test('recognises composed capabilities and ignores unmarked classes', async () => {
	class Named { name = '' }
	const Mixed = Uses(Default)(Named)
	assert.equal(isDefaultClass(Mixed), true)
	assert.equal(isDefaultClass(Named), false)
	assert.equal(await findDefaultObject(Named, source()), undefined)
})

test('keeps only the selected stored object as default', async () => {
	const db = source()
	db.readAll = () => assert.fail('Selecting a default should only read the current defaults')
	const low = Object.assign(new Priority(), { default: true, name: 'Low' })
	const normal = Object.assign(new Priority(), { default: true, name: 'Normal' })
	await db.save(low)
	await db.save(normal)
	assert.equal(low.default, false)
	assert.equal(normal.default, true)
	assert.equal(await findDefaultObject(Priority, db), normal)
})

test('restores the previous flag if selecting another default fails', async () => {
	const db = source()
	const normal = Object.assign(new Priority(), { default: true, name: 'Normal' })
	await db.save(normal)
	const failing = Object.assign(new Priority(), { default: true, name: 'Fail' })
	await assert.rejects(db.save(failing), /Write failed/)
	assert.equal(normal.default, true)
})

test('resolves new objects in actions and storage without changing existing selections', async () => {
	const db = source()
	const normal = Object.assign(new Priority(), { default: true, name: 'Normal' })
	await db.save(normal)
	const action = new DefaultObjectAction()
	const ticket = await action.getObject({ getObject: async () => undefined, type: Ticket })
	assert.equal(ticket.priority, normal)
	const selected = Object.assign(new Ticket(), { id: 8, priority: new Priority() })
	const existing = await action.getObject({ getObject: async () => selected, type: Ticket })
	assert.equal(existing, selected)
	assert.notEqual(existing.priority, normal)
	const saved = await db.save(new Ticket())
	assert.equal(saved.priority, normal)
	await db.save(selected)
	assert.notEqual(selected.priority, normal)
})
