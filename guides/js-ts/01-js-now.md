# JavaScript you write now

The long JavaScript guide is the reference. This page is the language you actually type. ES6 is the baseline. The later additions below are not optional anymore. Browsers and Node have shipped them for years.

## Names

```javascript
const price = 30
let qty = 1
qty = 2
```

`const` means you will not reassign the name. The object it points at can still change: `order.qty = 2` is legal. `let` is for a name that will be reassigned. Do not use `var`. It ignores block scope and leaks out of `if` and `for`.

## Functions

```javascript
const line = (price, qty = 1) => price * qty

const taxed = (price, qty) => {
  const total = price * qty
  return total * 1.05
}
```

An arrow function does not have its own `this`. Use it for callbacks. Use `function` when you need `this` to be the object the method was called on.

```javascript
const menu = {
  name: "Masala Chai",
  label() {
    return this.name
  },
}
```

## Pull values apart, and copy them

```javascript
const item = { id: 1, name: "Masala Chai", price: 30 }
const { name, price } = item
const { id, ...rest } = item

const extras = ["hot", "sweet"]
const order = { ...rest, qty: 2, tags: [...extras, "takeaway"] }
```

`...` in an object or array copies one level. Nested objects are still shared. `structuredClone(order)` is a real deep copy. `JSON.parse(JSON.stringify(order))` drops `undefined`, dates, and maps. Prefer `structuredClone`.

## Text and safe access

```javascript
const label = `${name} — ${price}`

const city = item.location?.city ?? "unknown"
```

`?.` stops when the value is `null` or `undefined` and returns `undefined`. It does not stop on `0` or `""`.

`??` replaces only `null` and `undefined`. `||` also replaces `0` and `""`, which is wrong for a price or an empty note.

```javascript
const qty = 0
qty || 1    // 1   wrong. zero is a real quantity
qty ?? 1    // 0
```

## Modules

Each file is a module. One file exports. Another imports.

```javascript
export function line(price, qty = 1) {
  return price * qty
}

export const TAX = 0.05
```

```javascript
import { line, TAX } from "./billing.js"
```

`export default` is one unnamed export. Named exports are easier to search and to rename. Node and the browser both load real ES modules. `require` is the old CommonJS style. New code uses `import`.

## Arrays you will use every day

```javascript
const menu = [
  { name: "Masala Chai", price: 30, category: "chai" },
  { name: "Samosa", price: 25, category: "snacks" },
]

const names = menu.map((item) => item.name)
const chai = menu.filter((item) => item.category === "chai")
const total = menu.reduce((sum, item) => sum + item.price, 0)

menu.find((item) => item.price < 20)   // first match, or undefined
menu.some((item) => item.price > 100)  // true or false
menu.at(-1)                             // last item. menu[-1] is undefined
```

`map` builds a new array of the same length. `filter` builds a shorter one. `reduce` folds the array into one value. Do not use `reduce` when `map` or `filter` already says what you mean.

`at(-1)` is the last element. Negative indexes do not work with `[]`.

Copy before you sort. `sort` changes the array you already have.

```javascript
const byPrice = menu.toSorted((a, b) => a.price - b.price)
```

`toSorted` returns a new array. `sort` mutates. Same for `toReversed` and `toSpliced`. If your runtime is old and `toSorted` is missing, copy first: `[...menu].sort(...)`.

## Map and Set

```javascript
const byId = new Map([
  [1, "Masala Chai"],
  [2, "Samosa"],
])
byId.get(1)

const seen = new Set(["chai", "chai", "snacks"])
seen.has("chai")   // true
;([...seen])       // ["chai", "snacks"]
```

Use a `Map` when the key is not a simple string you own. Use an object when you are modeling a record with known fields. Use a `Set` when the only question is “have I seen this?”.

```flow
const | A name you will not reassign
Arrow | A function for a callback
Spread | Copy one level into a new object or array
?. and ?? | Missing is safe. Zero is still zero.
import | One file uses what another file exported
map filter reduce | Build a new array, or fold it to one value
```

```layers
let and const | Block scope. var leaks.
Destructure | Pull fields out by name
Optional chaining | item.location?.city
Nullish | ?? keeps 0 and ""
Modules | export and import, not a shared global
Array methods | map, filter, find, at, toSorted
```

## Do this once

Given the `menu` above, return the names of items cheaper than 30, cheapest first, without changing `menu`. Then read `order.customer?.city ?? "Pune"` out loud and say what it does when `customer` is missing and when `city` is `""`.
