# Async routes

`async def` lets a route wait for network calls without freezing the worker. It does not make computation faster, and a blocking call inside it is worse than a normal function.

## 1. Two kinds of route

```python
@app.get("/sync")
def sync_route():
    return {"mode": "thread"}

@app.get("/async")
async def async_route():
    return {"mode": "event loop"}
```

FastAPI runs a plain `def` route in a thread pool, so a blocking call in there only occupies one thread. It runs an `async def` route on the event loop, which is a single thread. The loop can serve other requests only while your function is sitting on an `await`.

| The route | Use it when |
| --- | --- |
| `def` | No waiting, or you call a library that blocks (many database drivers, `requests`, `time.sleep`) |
| `async def` | You `await` an async database driver or an async HTTP client |

An `async def` with no `await` is just a normal function wearing a costume.

## 2. Overlap independent waits

```python
import asyncio
from fastapi import FastAPI

app = FastAPI()

async def fetch(name: str) -> dict:
    await asyncio.sleep(0.1)          # stands in for a network call
    return {"name": name}

@app.get("/plan")
async def plan():
    weather, places = await asyncio.gather(
        fetch("weather"),
        fetch("places"),
    )
    return {"weather": weather, "places": places}
```

`gather` starts both and waits until both finish. In sequence this would take about 0.2 seconds. Overlapped, it takes about 0.1. This only works because `asyncio.sleep` yields the loop. `time.sleep(0.1)` would freeze the loop, and every other request on that worker would wait behind it.

```flow
plan starts | Two fetches are scheduled together
await gather | The loop is free while both sleep
Both return | plan builds one JSON object
Response | 200 with weather and places
```

The real version of `fetch` is `httpx.AsyncClient`, not `requests`. `requests.get` blocks the loop the same way `time.sleep` does.

```python
import httpx

async def fetch_weather(city: str) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.get(f"https://example.test/weather/{city}")
        response.raise_for_status()
        return response.json()
```

## 3. A stream sends pieces before the function returns

```python
from fastapi.responses import StreamingResponse

async def events():
    for name in ("weather", "places"):
        yield f"data: {name}\n\n"

@app.get("/stream")
def stream():
    return StreamingResponse(events(), media_type="text/event-stream")
```

Each `yield` is one server-sent event. The client sees `weather` before `places` is ready. Return `StreamingResponse`. Do not return the generator itself and expect JSON.

## Say this

"A def route runs in a thread pool, so blocking code stays isolated. An async route runs on the event loop, so I only await libraries that actually yield. gather overlaps independent network calls. time.sleep or requests inside async def stalls every request on that worker."

## Mistake to avoid

Marking every route `async def` out of habit, then calling a synchronous database session inside it. You just blocked the loop. Either use an async driver and `await` it, or keep the route as `def`.
