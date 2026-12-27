# Async services: Yatra planner

Yatra is the first app whose route does almost no work. It checks the dates, then asks three other modules to talk to the network.

```python
weather_data, places_data, currency_rates = await asyncio.gather(
    fetch_weather(...),
    fetch_places(travel_request.destination),
    fetch_currency_rates(travel_request.base_currency),
)
```

`gather` runs the three coroutines concurrently. The time you wait is about the slowest call, not the sum. If you had written three `await` lines one after another, the waits would stack.

The checks before `gather` are ordinary and they matter:

- start after end → 400
- zero days → 400
- more than 14 days → 400

Those are domain rules. Pydantic already checked that the JSON contained dates. Pydantic does not know that a trip cannot be backwards.

```flow
POST /plan | TravelRequestModel parses destination and dates
Domain checks | 400 if the range is backwards, empty, or over 14 days
gather | weather, places, and currency start together
Slowest call returns | The other two have been in flight the whole time
One JSON object | weather_data, places_data, currency_rates
```

Say this: “I validate the thing the type system cannot see, then I overlap independent I/O, then I return one object so the client does not call three services.”

## Streaming is the same work, shown as it finishes

`routes/stream.py` does not wait for all three before the first byte. It yields Server-Sent Events.

```python
def format_sse(data, event=None) -> str:
    json_data = json.dumps(_jsonable(data))
    if event is None:
        return f"data: {json_data}\n\n"
    return f"event: {event}\ndata: {json_data}\n\n"
```

An SSE message is text: an optional `event:` line, a `data:` line, and a blank line. `_jsonable` walks the value and turns Pydantic models into dicts and `date` values into strings, because `json.dumps` cannot do that itself.

The generator then yields a start event, fetches weather, yields weather, fetches places, yields places, fetches currency, yields currency, yields complete. The route returns `StreamingResponse`.

```flow
POST /stream/plan | Same date checks as /plan
yield start | Client sees the first event immediately
await weather | Then an event with weather_data
await places | Then an event with places_data
await currency | Then an event with currency_data
yield complete | The stream ends
```

Notice the trade. `/plan` is faster end-to-end because the three calls overlap. `/stream/plan` is slower end-to-end because they run in order, and it is better to watch because each result arrives when it is ready. Pick the one the screen needs. Don’t describe them as the same design.

The root handler lists the paths, including `GET /plan/stream`. The stream route is `POST /stream/plan`. Trust the decorator, not the string in the welcome JSON. A wrong entry on the index page is a documentation bug, and `/docs` will show the real method.
