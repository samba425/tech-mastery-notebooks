# Async Python, before FastAPI

Yatra’s `await asyncio.gather(...)` is ordinary Python. Learn it here. The route is only where it gets called.

## A coroutine does not run until you await it

```python
import asyncio

async def fetch(name, seconds):
    print("start", name)
    await asyncio.sleep(seconds)
    print("done", name)
    return name

async def main():
    result = await fetch("weather", 1)
    print(result)

asyncio.run(main())
```

`fetch(...)` returns a coroutine object. Nothing inside it has run. `await` runs it until the next `await`, then lets other tasks use the thread while it waits. `asyncio.sleep` stands in for a network call. `time.sleep` does not. `time.sleep` freezes the whole thread, including every other request on that worker.

## Overlap independent waits

```python
async def main():
    weather, places = await asyncio.gather(
        fetch("weather", 2),
        fetch("places", 2),
    )
    print(weather, places)

asyncio.run(main())
```

Both start, both wait about two seconds, and the function continues when both are done. Total wait is about two seconds, not four. That is the Yatra `/plan` design.

Awaiting one after another is the stream design: the client sees weather before places starts.

```python
weather = await fetch("weather", 2)
places = await fetch("places", 2)
```

## What must not go inside async def

SQLite and `requests` block. If you call them directly inside `async def`, every other request on that worker waits too. Two honest choices:

- Declare the route with `def`, not `async def`. FastAPI runs it in a threadpool. Rangmanch and Dabbawala do this. Their database calls are synchronous.
- Or call the blocking function with `asyncio.to_thread(...)`.

`await` inside a normal `def` is a syntax error. An `async def` that never awaits still works, and it blocks if the body blocks.

```layers
async def | Declares a coroutine. Calling it does not run it.
await | Runs it, and yields the thread at the wait
gather | Starts several coroutines and waits for all of them
def route | For blocking database code. FastAPI uses a threadpool.
async route | For network waits you can await
time.sleep | Blocks the worker. Do not use it in a route.
```

```flow
Call fetch | You hold a coroutine. No network yet.
await or gather | The body starts
Hit a real wait | Other requests can run
Wait finishes | The coroutine resumes
return | The route builds one JSON object, or yields one event
```

## Do this once

Run the `gather` example and watch both “start” lines print before either “done”. Then replace `asyncio.sleep` with `time.sleep` and watch the second task wait for the first. That difference is the interview answer.
