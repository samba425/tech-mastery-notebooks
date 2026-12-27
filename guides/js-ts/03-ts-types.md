# TypeScript types that prevent bugs

TypeScript is JavaScript plus a check that runs before the program starts. The types are erased when the code runs. They do not slow the page. They stop a class of mistakes in the editor and in `tsc`.

Turn `strict` on. Without it, TypeScript will accept the bugs you are trying to catch. The next lesson shows the config. This lesson is the types.

## Annotate the boundary

```typescript
function line(price: number, qty: number = 1): number {
  return price * qty
}

type MenuItem = {
  id: number
  name: string
  price: number
  category: "chai" | "snacks" | "combos"
}

const item: MenuItem = {
  id: 1,
  name: "Masala Chai",
  price: 30,
  category: "chai",
}
```

A union ` "chai" | "snacks" | "combos" ` means the value is one of those three. `"snack"` does not compile. That is the category bug from the chai menu, caught before you run it.

You do not have to annotate a local variable when the value already shows the type. Annotate function arguments, return values when they are not obvious, and data that crossed a boundary: JSON, a form, a query parameter.

## `unknown` is honest. `any` switches the check off.

```typescript
function priceOf(input: unknown): number {
  if (typeof input !== "object" || input === null || !("price" in input)) {
    throw new Error("no price")
  }
  const record = input as { price: unknown }
  if (typeof record.price !== "number") throw new Error("price is not a number")
  return record.price
}
```

`unknown` means “I will not touch this until I check it.” `any` means “trust me,” and then `input.price.toFixed()` compiles even when `price` is a string. JSON from `response.json()` is `any` in the old DOM types and `unknown` in careful wrappers. Treat it as `unknown`.

`null` is not an object you can index. The `input === null` check matters because `typeof null` is `"object"`.

## Narrowing

```typescript
function label(value: string | number): string {
  if (typeof value === "number") return value.toFixed(0)
  return value
}
```

After the `if`, TypeScript knows `value` is a number in that branch and a string in the other. This is narrowing. It is the whole point of a union.

Optional fields use `?`. Read them with `?.` and `??`, the same operators as JavaScript. The type then includes `undefined`.

```typescript
type Order = { id: number; note?: string }

function noteOf(order: Order): string {
  return order.note ?? ""
}
```

## A discriminated union

When a value is one of several shapes, give them a shared field that says which shape.

```typescript
type Result =
  | { ok: true; item: MenuItem }
  | { ok: false; status: number; message: string }

function text(result: Result): string {
  if (result.ok) return result.item.name
  return `${result.status}: ${result.message}`
}
```

In the `true` branch, `item` exists. In the `false` branch, `status` exists. TypeScript will not let you read `item` after you have checked `ok` and it was false. This replaces a lot of casting.

## Generics, only when the type depends on the caller

```typescript
function first<T>(items: T[]): T | undefined {
  return items[0]
}

const name = first(["chai", "samosa"])  // string | undefined
```

`T` is filled in from the argument. You write a generic when the output type is the input type. You do not write one to look advanced. `first` without `T` would have to return `any` or `unknown`, and the caller would lose the string.

## The utility types you will actually use

```typescript
type Draft = Partial<MenuItem>
type Preview = Pick<MenuItem, "id" | "name">
type WithoutPrice = Omit<MenuItem, "price">
type ById = Record<number, MenuItem>
```

`Partial` makes every field optional. That is a PATCH body. `Pick` and `Omit` build a view of an existing type so you do not maintain two hand-written copies. `Record` is a dictionary with a known key type and value type.

```typescript
const menu = [
  { id: 1, name: "Masala Chai", price: 30, category: "chai" },
] as const

type Category = (typeof menu)[number]["category"]  // "chai"
```

`as const` freezes the literal types. Without it, `category` widens to `string` and the union disappears.

`satisfies` checks that a value matches a type without widening it.

```typescript
const routes = {
  menu: "/menu",
  orders: "/orders",
} satisfies Record<string, `/${string}`>
```

The check fails if a value is not a path. The keys stay `"menu" | "orders"`, not `string`.

```flow
Annotation | On arguments and on data from outside
Union | One of these shapes, nothing else
unknown | Check it before you use it
Narrowing | if and typeof change the type in that branch
Discriminant | A shared field picks the shape
Partial Pick Omit | Do not retype a model by hand
```

```layers
strict | The check is on. any is a hole in it.
Boundary | JSON and form values arrive as unknown
Union | Illegal strings fail at compile time
Narrow | The branch proves which type you have
Generic | The output type follows the input
satisfies | Check the value, keep the narrow type
```

## Do this once

Write the `Result` type and `text`. Pass a success and a failure. Then change `text` so it reads `result.item` without checking `ok`, and read the compiler error. That error is the lesson.
