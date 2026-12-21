[![npm version](https://img.shields.io/npm/v/@itrocks/default-object?logo=npm)](https://www.npmjs.org/package/@itrocks/default-object)
[![npm downloads](https://img.shields.io/npm/dm/@itrocks/default-object)](https://www.npmjs.org/package/@itrocks/default-object)
[![GitHub](https://img.shields.io/github/last-commit/itrocks-ts/default-object?color=2dba4e&label=commit&logo=github)](https://github.com/itrocks-ts/default-object)
[![issues](https://img.shields.io/github/issues/itrocks-ts/default-object)](https://github.com/itrocks-ts/default-object/issues)
[![discord](https://img.shields.io/discord/1314141024020467782?color=7289da&label=discord&logoColor=white)](https://25.re/ditr)

# default-object

Declare default business object references and resolve them when creating records.

*This documentation was written by an artificial intelligence and may contain errors or approximations.
It has not yet been fully reviewed by a human. If anything seems unclear or incomplete,
please feel free to contact the author of this package.*

## Installation

```sh
npm i @itrocks/default-object
```

## Declare a reference

Compose or extend `Default` on a stored business class. It adds the boolean property `default = false`.
Use `defaultObjectOf` in a field initialiser to declare a reference to the selected default of that class:

```ts
import { Default }         from '@itrocks/default-object'
import { defaultObjectOf } from '@itrocks/default-object'
import { Store }           from '@itrocks/store'

@Store()
export class Priority extends Default
{

	name = ''

}

@Store()
export class Ticket
{

	priority = defaultObjectOf(Priority)

}
```

The initialiser is synchronous and preserves TypeScript inference: `ticket.priority` has type `Priority`.
It creates a marked instance; it does not query storage during construction. Resolve these declarations before using
an object outside the framework's creation actions or persistence flow.

Set `normal.default = true` and save it to select the default. Saving another flagged record clears the previous flag
in the same transaction. A class may have no selected default.

In HTML lists, `default` displays a check mark (`✓`) when true and an empty cell when false.
Other views and boolean properties keep their usual rendering.

## Public API

- `Default` supplies `default: boolean = false` as a base class or a mixin.
- `defaultObjectOf(type)` returns a typed placeholder created with `new type()`. The class must be constructible
  without arguments. Mixins applied with `Uses` and ordinary inheritance are recognised.
- `findDefaultObject(type, source = dataSource())` asynchronously returns the stored flagged record, or `undefined`
  if there is no default or the class does not use `Default`.
- `resolveDefaultObjects(object, source = dataSource())` asynchronously replaces only the object's own marked
  references and returns the same object. Explicit values and unmarked empty references are preserved.
- `isDefaultClass(target)` recognises `Default`, subclasses and composed mixins on a class or instance.

When no default exists, resolution replaces the placeholder with `undefined`. The synchronous initialiser's inferred
`Priority` type describes the expected configured reference; consumers permitting no configured default must account
for `undefined` when reading the resolved value.

## Use with it.rocks

Installing the package activates its additive configuration:

- `DefaultObjectAction` composes `Action.getObject` and resolves declared references only when creating an object.
- `DefaultObjectStorage` composes `DataSource.save`, resolves new objects before writing them and maintains a single
  flagged default per business class. Existing objects retain their selections.

Persistence of flagged defaults requires the adapter's `transaction`, `withTableLock` and `onRollback` capabilities.
The configured MySQL adapter supplies them. Schema maintenance runs through ordinary storage reads before the
transaction; no manual schema queries are needed.

## Use outside it.rocks

Resolve an explicitly constructed object with your data source before using it:

```ts
import { resolveDefaultObjects } from '@itrocks/default-object'

const ticket = await resolveDefaultObjects(new Ticket(), source)
```

To activate automatic resolution and default uniqueness outside framework composition, apply
`DefaultObjectAction` to your action base and `DefaultObjectStorage` to your data source with
[`Uses`](https://github.com/itrocks-ts/uses). Plain `new Ticket()` alone retains the placeholder until resolution.
