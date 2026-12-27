# Async JavaScript

JavaScript runs one function at a time. A network call must not freeze that thread. A promise is the object that represents a result which is not here yet. `async` and `await` are how you read that object in order.

## A promise is pending, then settled

```javascript
function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(ms), ms)
  })
}

const pending = wait(10)
pending.then((value) => console.log("done", value))
```

`then` runs after the promise resolves. The call to `wait` returns immediately. The `console.log` runs later.

`reject` is the failure path. A network error, a thrown exception inside `then`, or an explicit `reject` all settle the promise as rejected.

## async and await

```javascript
async function loadMenu() {
  const response = await fetch("/menu")
  if (!response.ok) {
    throw new Error(`menu failed: ${response.status}`)
  }
  return response.json()
}
```

`await` pauses this function until the promise settles. Other code on the page can run during the pause. `fetch` does not throw on a 404. It resolves with `response.ok === false`. You have to check the status yourself. A network failure, such as the server being down, does reject.

```javascript
async function show() {
  try {
    const menu = await loadMenu()
    console.log(menu)
  } catch (error) {
    console.error(error.message)
  }
}
```

An `async` function always returns a promise. A thrown error becomes a rejection. If nobody awaits it and nobody attaches `catch`, you get an unhandled rejection. Await it, or return it to a caller who will.

## Overlap independent calls

```javascript
const [weather, places] = await Promise.all([
  fetch("/weather").then((response) => response.json()),
  fetch("/places").then((response) => response.json()),
])
```

`Promise.all` waits for all of them, and fails fast if one rejects. The time you wait is about the slowest call, not the sum. This is the same idea as Python’s `asyncio.gather`.

`Promise.allSettled` waits for every call and tells you which ones failed. Use it when one failed lookup should not throw away the others.

```javascript
const results = await Promise.allSettled([loadMenu(), loadMenu()])
for (const result of results) {
  if (result.status === "fulfilled") console.log(result.value)
  else console.error(result.reason)
}
```

## Do not mix the styles by accident

```javascript
async function bad() {
  const data = fetch("/menu")
  return data.items
}
```

`fetch` returns a promise. `data.items` is `undefined`, because a promise has no `items`. You forgot `await`. The function still returns a promise, so the bug shows up in the caller as `undefined`, not as a thrown error at the `fetch` line.

`await` inside a loop runs one after another. That is correct when the next call needs the previous result. It is slow when the calls are independent. Independent calls go in `Promise.all`.

## A timeout

```javascript
async function loadWithTimeout() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    const response = await fetch("/menu", { signal: controller.signal })
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}
```

`finally` runs on success and on failure. Clearing the timer belongs there. Aborting the fetch rejects the promise with an `AbortError`.

```flow
Call fetch | You hold a promise. No JSON yet.
await | This function pauses. The page does not freeze.
response.ok | 404 still resolves. Check the status.
throw | Becomes a rejected promise
catch | The caller decides what the user sees
Promise.all | Independent calls run together
```

```layers
Promise | Pending, then fulfilled or rejected
async function | Always returns a promise
await | Pause this function, not the whole program
fetch | Resolves on HTTP errors. Rejects when the network fails.
all | Fail fast. allSettled keeps the successes.
AbortController | Stop a call that took too long
```

## Do this once

Write `loadMenu` against any URL that returns JSON, including a URL that 404s. Print the status when it fails. Then change two independent `await` lines into one `Promise.all` and say which one is faster, and why.
