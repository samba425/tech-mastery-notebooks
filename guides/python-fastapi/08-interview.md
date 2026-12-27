# Interview answers from these projects

Answer from the app you can open, not from a definition you memorized. Each answer below is short enough to say. The second sentence is the detail they ask for if they nod.

## FastAPI

**What does FastAPI actually do?**
It maps a path and a method to a function, parses inputs from type hints, and turns the return value into JSON. Uvicorn is the process that listens. In the foundation app that function is `read_root`, and the return value is a dict.

**Why `response_model` if you already return the right dict?**
The model is a contract. `MenuResponse` guarantees `status`, `count`, and `items`, and it fills `status` when the route forgets. Extra fields are dropped. A later change that returns a raw menu dict gets caught.

**Path parameter or query parameter?**
`/menu/3` identifies one item, so the id is in the path. `?category=chai` filters the collection, so it is a query parameter. A wrong type, such as `/menu/abc` when `item_id` is `int`, is 422 and the function does not run.

**What is 422 versus 404 versus 400 versus 401?**
422 is “this request is not the shape I declared.” 404 is “the shape was fine, and that resource is not here.” 400 is “the shape was fine, and the values break a rule,” such as a trip whose end date is before the start. 401 is “the credential is missing or wrong,” which is Kitab’s API key.

**What is `Depends`?**
A function FastAPI runs before the route. Kitab uses it twice: `get_session` hands over a database session and closes it afterwards, and `verify_api_key` rejects a bad `x-api-key` with 401 so `create_book` never runs. Reads stay public because that dependency is only on the write routes.

**Why two Pydantic classes for one table?**
`BookCreate` is input. `BookRead` is output. `Book` is the row. One class for all three lets a client set the id.

## The bugs in this repo

**Pincode lookup returns 404 for a code that is not six digits. Why?**
`InvalidPinCodeError` is registered with `pincode_not_found_handler`, which always sends 404. `invalid_pincode_handler` returns 400 and is never attached. The fix is to register each exception with its own handler.

**Why is `GET /health` on Dabbawala a 404?**
`app.get("/health")` is called without `@`, so it returns a decorator that is thrown away. `health_check` is never registered.

**Where is the RAG app unsafe?**
The API key is written in `query.py`. It should be read from the environment, and the published key should be rotated. Also, `question: str` on that POST is a query parameter. A JSON body needs a model.

## Data and async

**When do you create tables?**
During startup. Rangmanch does it in `lifespan`, before `yield`. Kitab does it in `@app.on_event("startup")`. Not inside the route.

**How do you page a list?**
`skip` and `limit` as query params with `ge` and `le`, then `offset` and `limit` on the SQL query. Dabbawala caps `limit` at 100. Filtering by status is a `WHERE`, not a Python loop over every row.

**Why `asyncio.gather` in Yatra?**
Weather, places, and currency don’t depend on each other. `gather` overlaps them. The streaming route awaits them one by one so the client can see each result as it arrives. Overlap is faster. Streaming is more visible. They are different choices.

**What is an SSE message here?**
`event:` line, `data:` line, blank line. `_jsonable` converts models and dates first, because `json.dumps` will not.

## A design question

**Walk me through one request in an app you built.**

Use Yatra if they want concurrency. Use Kitab if they want auth. The Yatra version:

“`POST /plan` hits `create_travel_plan`. FastAPI builds a `TravelRequestModel` or returns 422. The function rejects a backwards range, an empty trip, and anything over 14 days with 400. Then `asyncio.gather` waits on weather, places, and currency together. The route returns one JSON object with the three results. The stream route is the same checks, but it yields an SSE event after each service instead of overlapping them.”

If you can say that without reading it, you can sit the interview. The Python course next to this one is the longer language reference. This page is the one to revise the night before.
