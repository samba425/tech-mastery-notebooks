# Async services: Yatra planner

Yatra is the first app whose route does almost no work itself. It checks the dates, then asks three modules to talk to the network. Folder: `fastapi/fastapi/yatra-app`. Run Uvicorn from the `app` directory, or with `app.main:app` from the project root, matching how the imports are written (`from routes.planner import ...`).

## The shape

| File | Job |
| --- | --- |
| `app/main.py` | Creates the app and mounts two routers |
| `app/model.py` | `TravelRequestModel`: destination, start, end, currency |
| `app/routes/planner.py` | `POST /plan/` waits for all three, then returns one JSON |
| `app/routes/stream.py` | `POST /stream/plan` sends an event after each service |
| `app/services/weather.py`, `places.py`, `currency.py` | The actual calls, with a small cache |
| `app/services/cache.py` | A dict in memory, with a time-to-live |
| `tests/test_stream_serialization.py` | Proves the SSE helper can encode models and dates |

```python
class TravelRequestModel(BaseModel):
    destination: str
    start_date: date
    end_date: date
    base_currency: str = "INR"
```

Pydantic parses `"start_date": "2026-04-01"` into a `date`. It does not know that the end must be after the start. That rule is in the function:

```python
if travel_request.start_date > travel_request.end_date:
    raise HTTPException(status_code=400, detail="Start date cannot be after end date")
trip_days = (travel_request.end_date - travel_request.start_date).days
if trip_days < 1:
    raise HTTPException(status_code=400, detail="Travel plan must be at least 1 day long")
if trip_days > 14:
    raise HTTPException(status_code=400, detail="Travel plan cannot be longer than 14 days")
```

A missing date is 422. A backwards range is 400. Same request, two different failures, two different layers.

```bash
curl -X POST http://127.0.0.1:8000/plan/ \
  -H 'content-type: application/json' \
  -d '{"destination":"Pune","start_date":"2026-04-01","end_date":"2026-04-04","base_currency":"INR"}'
```

## Why gather

```python
weather_data, places_data, currency_rates = await asyncio.gather(
    fetch_weather(...),
    fetch_places(travel_request.destination),
    fetch_currency_rates(travel_request.base_currency),
)
```

The three calls do not need each other’s results. `gather` starts them together. You wait about as long as the slowest one, not the sum. If weather takes 2s, places 2s, and currency 1s, the route takes about 2s. Three separate `await` lines would take about 5s.

The route then returns one object. The client does not call three services and stitch them.

```layers
POST /plan | TravelRequestModel parses destination and dates
Domain checks | 400 if the range is backwards, empty, or over 14 days
gather | weather, places, and currency start together
Slowest call | The other two have been in flight the whole time
One JSON | weather_data, places_data, currency_rates
```

```flow
Parse JSON | 422 if a date is not a date
Check the range | 400 if the trip is impossible or too long
Start three coroutines | None of them waits for the others
await gather | Resume when all three have returned
Build the dict | One response, three sections
```

## The cache inside the service

`fetch_weather` and `fetch_currency_rates` call `get_cache` before the network and `set_cache` after, with `ttl=3600`. The cache is a module-level dict. It lives until the process exits. A second request for the same destination and dates can return without calling out again, if the hour has not passed.

```python
def get_cache(key: str) -> dict | None:
    if key not in _cache:
        return None
    entry = _cache[key]
    if time.time() - entry["timestamp"] > entry["ttl"]:
        del _cache[key]
        return None
    return entry["data"]
```

This is not shared across two Uvicorn workers. Each process has its own dict. It is also gone on restart. Say that if someone asks “is this Redis?” It is not. It is a teaching cache with the same get-or-fetch shape you would later point at Redis.

`places.py` does not use the cache. Weather and currency do. That is visible in the imports.

## Streaming is the same work, shown as it finishes

`POST /stream/plan` uses the same date checks, then yields Server-Sent Events one service at a time.

```python
def format_sse(data, event=None) -> str:
    json_data = json.dumps(_jsonable(data))
    if event is None:
        return f"data: {json_data}\n\n"
    return f"event: {event}\ndata: {json_data}\n\n"
```

An SSE message is text. Optional `event:` line, a `data:` line, then a blank line. `_jsonable` walks the value and turns Pydantic models into dicts and `date` values into strings, because `json.dumps` will not. The test file locks that behavior in.

The generator yields `start`, then weather, then places, then currency, then `complete`. The client sees weather before places has been requested. End-to-end this is slower than `/plan` because the waits do not overlap. It is better to watch.

```flow
POST /stream/plan | Same date checks as /plan
yield start | First event goes out immediately
await weather | Then an event with weather_data
await places | Then an event with places_data
await currency | Then an event with currency_data
yield complete | The stream ends
```

Pick `/plan` when the screen wants one finished object and the lowest total time. Pick `/stream/plan` when the screen should update as each section arrives. They are different products. Don’t describe them as the same design.

## The index page is wrong. The decorators are right.

`GET /` lists `GET /plan/stream`, `GET /plan/cache-stats`, and `DELETE /plan/cache`. The stream route is `POST /stream/plan`. There is no cache-stats route and no delete-cache route. `clear_cache()` exists in `cache.py` and nothing mounts it.

Trust the decorator and `/docs`, not the welcome JSON. A string in a dict is not a route.

## Sync or async here

These route functions are `async def` because they `await` network calls. Rangmanch is a plain `def` because SQLite blocks and there is nothing to await. Putting `requests.get` or a blocking database call directly inside `async def` stalls every other request on that worker. `await` is only useful when the thing you call actually yields.

## Practice

1. POST a plan whose end date is before the start. Read the 400.
2. POST a body with `"start_date": "April"`. Read the 422 and name the layer that produced it.
3. POST a valid 3-day plan twice. The second weather lookup can come from the cache. Find the `if cached_data` branch and say what key it used.
4. Open `/docs` and find the stream path. Compare it with the path printed by `GET /`.
5. Read `tests/test_stream_serialization.py` and say what would break if `_jsonable` forgot dates.
