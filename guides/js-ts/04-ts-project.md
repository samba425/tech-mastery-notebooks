# A TypeScript project that typechecks

Types in a file do nothing if the project is configured to ignore them, or if the module settings fight the runtime. This is the setup current tools expect.

## The config

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noEmit": true,
    "skipLibCheck": true,
    "isolatedModules": true
  },
  "include": ["src"]
}
```

`strict` turns on null checks and implicit-any checks. Leave it on.

`moduleResolution: "bundler"` matches Vite, Next, and any tool that resolves imports the way a bundler does. `"node"` is the old resolver. It rejects extensionless imports and package exports that those tools accept.

`verbatimModuleSyntax` means a type import must be written `import type`. The compiler will not silently delete a value import that you only used as a type. That deletion used to surprise people at runtime.

`noUncheckedIndexedAccess` makes `items[0]` the type `T | undefined`. An array access can be missing. The compiler should say so.

`noEmit: true` when a bundler emits the JavaScript. `tsc` only typechecks. If you are not using a bundler, remove `noEmit` and set `outDir`.

Run the check:

```bash
npx tsc --noEmit
```

A green run means the types hold. It does not mean the tests pass.

## Import types as types

```typescript
import { line } from "./billing.js"
import type { MenuItem } from "./types.js"

export function label(item: MenuItem): string {
  return `${item.name} — ${line(item.price, 1)}`
}
```

`import type` is erased. It cannot be called. If you need both a value and a type from the same module:

```typescript
import { createItem, type MenuItem } from "./menu.js"
```

With `verbatimModuleSyntax`, writing `import { MenuItem }` when `MenuItem` is only a type is an error. That error is useful. It stops a runtime import of something that does not exist as a value.

## Prefer a union over an enum

```typescript
type OrderStatus = "preparing" | "picked_up" | "delivered"

function next(status: OrderStatus): OrderStatus {
  if (status === "preparing") return "picked_up"
  if (status === "picked_up") return "delivered"
  return "delivered"
}
```

A string union is plain JavaScript after compilation. A TypeScript `enum` compiles to an object, and a numeric enum can accept values you did not list. Use an `enum` only when you need the object at runtime and you already have one. New code uses a union.

## Model the request and the response separately

```typescript
type OrderCreate = {
  item: string
  qty: number
}

type Order = OrderCreate & {
  id: number
  status: OrderStatus
}

function create(input: OrderCreate): Order {
  return { ...input, id: 1, status: "preparing" }
}
```

`OrderCreate` has no `id` and no `status`. The caller cannot set them. This is the same split as `BookCreate` and `BookRead` in the FastAPI course. The language changed. The boundary did not.

A PATCH body is `Partial<OrderCreate>` or a dedicated type with optional fields. Do not use `Partial<Order>`, or the client can patch `id`.

## A function that proves a type

```typescript
function isMenuItem(value: unknown): value is MenuItem {
  if (typeof value !== "object" || value === null) return false
  const record = value as Record<string, unknown>
  return typeof record.id === "number" && typeof record.name === "string"
}
```

`value is MenuItem` is a type predicate. After `if (isMenuItem(value))`, TypeScript treats `value` as `MenuItem`. The predicate is only as honest as the checks inside it. A predicate that returns `true` without checking is a lie the compiler will believe.

## What the long guides still are

The JavaScript Complete Guide and the TypeScript Complete Guide stay in this section as the reference: DOM, React, Node, generics in depth, decorators. They were written before optional chaining, `??`, `toSorted`, `satisfies`, and `moduleResolution: "bundler"`. When they disagree with this page, this page is the one to follow.

```flow
strict | Fail the build on null and implicit any
bundler | Resolve imports the way the app does
import type | A type is not a runtime value
Union | A status is three strings, not an enum object
Separate types | The client cannot set id
tsc --noEmit | The check. Tests are a different command.
```

```layers
tsconfig | strict, ES2022, bundler, verbatimModuleSyntax
Editor | Red underline before you run
import type | Erased. Cannot be called.
String union | No extra object in the output
Create vs stored | Two types, one resource
Predicate | A function that narrows unknown
```

## Do this once

Put the config above in `tsconfig.json`. Write `OrderCreate` and `create`. Call `create` with an `id` field and confirm `tsc` rejects it. Remove the `id`. Run `npx tsc --noEmit` and keep the output.
