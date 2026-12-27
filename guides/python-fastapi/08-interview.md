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

## Walk one app without the file open

Pick one. Say the files, then one success, then one failure.

**Chai menu.** `data.py` holds nine dicts. `GET /menu` returns all of them inside `MenuResponse`, which fills `status` with `"success"`. `GET /menu?category=chai` filters. `GET /menu/1` scans for that id. `GET /menu/abc` is 422 because `item_id` is `int`. `GET /menu/99` is 404 from `HTTPException`. `?category=snack` is also 404, because the data says `snacks`, and the description string is not a check.

**Pincode.** Six-digit check for one code is a hand-written exception. For a bulk body it is a `field_validator`, so a bad list is 422. A missing code inside an otherwise valid bulk list is not an error. It lands in `missing` and the status stays 200. `GET /pincode/12` is supposed to be 400 and is actually 404, because `InvalidPinCodeError` is registered with the not-found handler.

**Rangmanch.** Three models: table, create, read. `POST /review/` copies `ReviewCreate` into a `Review`, commits, refreshes, and returns the new id. PATCH dumps with `exclude_unset=True` so a body that only has `rating` does not wipe `comment`. The average is `func.avg` in SQL. Startup creates tables in `lifespan`. `get_session` yields a session inside `with`, so it closes after the route.

**Dabbawala.** New orders start as `preparing` because the client cannot send a status. `?status=shipped` and `?limit=500` are both 422. `GET /health` is 404 because the decorator is missing its `@`. Filtering by `created_date` can 500, because that parameter is a `str` and `datetime.combine` needs a `date`. `/stats/daily` types it as `date` and works.

**Kitab.** No header on a write is 422. A wrong `x-api-key` is 401 and `create_book` does not run. `GET /books/` is public and hides sold rows in SQL. A repeated email is 400. The key in `auth.py` is the thing you would reject in review. `BookCreate` has no `is_sold`, so the client cannot set it on create.

**Yatra.** Backwards dates are 400. An unparseable date is 422. `asyncio.gather` overlaps weather, places, and currency. `POST /stream/plan` awaits them in order and yields an SSE event after each. The welcome JSON lists paths that are not registered. Weather and currency consult an in-memory cache with a one-hour TTL. That cache is not Redis and it is not shared across workers.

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
