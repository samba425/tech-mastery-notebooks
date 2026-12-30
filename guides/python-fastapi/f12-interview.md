# FastAPI interview questions

Say the first sentence, then stop. The second paragraph is for when they say "go on." Every answer here is something the earlier lessons already taught you to build. The last section is a two-minute design you should be able to give with the file closed.

The Python questions are the other page. FastAPI interviews assume those: mutability, `await`, the GIL, dict cost.

## What a good answer sounds like

Lead with the mechanism, then the status code or the failure. "Depends runs a function before my route" beats "Depends is used for dependency injection." Status codes are the fastest way to sound like you have shipped an API.

---

## The stack

**What does FastAPI do, and what do Uvicorn, Starlette, and Pydantic do?**
Uvicorn is the process listening on the port. Starlette is the ASGI toolkit underneath: routing, requests, responses, middleware. FastAPI adds dependencies, validation from type hints, and OpenAPI docs. Pydantic checks the data. You can use Pydantic with no web framework.

If they ask "why is it fast": the number people quote is Starlette plus not blocking the event loop. The framework name does not make a route fast. A blocking call inside `async def` makes it slow.

**ASGI or WSGI?**
WSGI is synchronous, one request occupies the worker until the function returns. Flask and the old Django stack speak WSGI. ASGI is the async version: the worker can pause a request on `await` and serve another. FastAPI is ASGI. You run it with an ASGI server, Uvicorn, not with the WSGI `gunicorn` worker class. Gunicorn is still useful as the process manager in front of Uvicorn workers.

**Where do `/docs` and `/redoc` come from?**
From the code. Paths, types, `Query`, body models, and `response_model` become an OpenAPI schema at `/openapi.json`. Swagger and ReDoc only render that schema. A parameter missing from the docs is missing from the signature. You do not maintain a second document.

**How would you explain FastAPI against Flask?**
Flask does not validate the body or publish a schema unless you add extensions. You pull JSON off the request yourself. FastAPI declares the shape in the function signature, rejects a bad request before your code runs, and the docs come free. Flask is a fine choice for a server-rendered site. For a JSON API with several clients, the schema is the point.

---

## Parameters and models

**Path, query, or body?**
The path identifies one resource, `/items/3`. The query filters or pages a collection, `?page=2`. A document to create or replace is the body, and a body is a Pydantic model. A bare `name: str` is a query parameter even on POST. That is the bug where the client sends JSON and the field arrives empty.

**What happens on `GET /items/abc` when `item_id` is `int`?**
422, and the function does not run. The response body has `loc: ["path", "item_id"]`. I do not catch that. Pydantic already explained which field failed. A bad query is `["query", "page"]`. A bad body field is `["body", "price"]`.

**Why a response model if you already return the right dict?**
It is a filter and a contract. A password field that is not on `UserOut` is dropped. A response missing a required field fails, as a 500, because you broke your own contract. The same model is what the docs advertise, so the client is not guessing.

**Why three classes for one table?**
`ItemIn` is what the client may send: no id, no `is_admin`, no server-owned flag. The table class is the row. `ItemOut` is what we return. One class for all three is a mass-assignment bug. The client sets the id, or reads the password hash, or marks themselves sold.

**What does `exclude_unset=True` change on a PATCH?**
It keeps only the fields present in the JSON. `{"price": 30}` updates the price and leaves the name. Without it, the name is overwritten with the default. A field sent as `null` is included. A field left out is not. That is the difference between "clear this" and "do not touch this."

**PUT or PATCH?**
PUT replaces the resource. The client sends the whole document, and missing fields go back to defaults. PATCH sends a partial change, which is the `exclude_unset` case. POST creates. POST twice creates twice unless you add an idempotency key. PUT of the same document twice leaves the resource the same.

**What is `Annotated` for?**
`page: Annotated[int, Query(ge=1)] = 1` attaches a rule without hiding the type. The older `page: int = Query(1, ge=1)` still works. New code uses `Annotated`. Both show up in the docs, and both 422 when `page=0`.

---

## Status codes

Say the code, then one sentence on who is wrong.

| Code | Who is wrong | Example |
| --- | --- | --- |
| 200 | Nobody. Here is the body | A list |
| 201 | Nobody. Something now exists | POST created a row, and the body contains it |
| 204 | Nobody, and there is no body | A delete |
| 400 | The client, and the JSON was valid | End date before start, when you did not model that rule |
| 401 | The client has not proved who they are | Missing token, bad token, bad password |
| 403 | We know who they are and this is not theirs | A good token aimed at someone else's row |
| 404 | The id was valid and the row is not there | Item 99 |
| 409 | The request conflicts with current state | Email already registered |
| 422 | The shape does not match the declaration | `/items/abc`, `price: "free"`, `limit=10000` |
| 500 | Us | An unhandled exception, or a response that fails `response_model` |

**The client got 200 and an `{"error": ...}` body. What do you tell them?**
That the API is wrong. Clients branch on the status code. A 200 that means failure trains them to ignore it, and a retry, a metric, and a gateway all treat it as success.

**401 or 403, they push.**
401 means try again as someone. 403 means another login will not help. If revealing that an id exists is a problem, return 404 for both "missing" and "not yours." Say that tradeoff out loud. It sounds like you have thought about it.

---

## Dependencies, async, and the process

**What is `Depends`?**
A function FastAPI calls before the route and whose return value is passed in. Shared query params, a database session, and an auth check are the same mechanism. I write `Depends(fn)`, not `fn()`, because FastAPI has to call it in order to read its parameters, run it once per request, and run the cleanup.

**Why `yield`?**
Code before `yield` opens the resource. The route runs. `finally` after `yield` closes it, including when the route raised. A dependency that `return`s is already over, so it has nowhere to put the close. Sessions, locks, and files use `yield` for that reason.

**A dependency on the router, or on the route?**
On the router when every route in that group needs it, including the ones added later. A public `GET /items` must not live on a router whose dependency returns 401. Put the check on the write routes instead.

**`def` or `async def`?**
`def` runs in a thread pool, so a blocking call occupies one thread and the loop keeps going. `async def` runs on the event loop. Use it only when you `await` an async database driver or HTTP client. `requests` or `time.sleep` inside `async def` stalls every other request on that worker. An `async def` with no `await` is a normal function in a costume.

**What does `asyncio.gather` buy you?**
Independent waits overlap. Two 100 ms calls take about 100 ms, not 200. It does nothing for CPU work. One of the calls blocking, rather than awaiting, blocks the whole gather.

**What breaks when you run two workers?**
Anything stored in a process-local dict: an in-memory cache, a rate-limit counter, a set of logged-in users. Workers do not share memory, and a restart empties it. That state belongs in Redis or the database. Say this before anyone asks you to "just use a global."

**Lifespan or `@app.on_event("startup")`?**
Lifespan. Code before `yield` runs once, before the first request: create tables, open a client. Code after `yield` runs on the way down. The `on_event` hooks still work and are on the way out. Creating the engine inside a route builds a new pool on every call.

---

## Database

**How is a session scoped?**
One engine for the process, created at import. One session per request, from a dependency that yields it inside `with Session(engine)`. The route never opens the engine. `create_all` or migrations run from the lifespan, not from a request.

**What has to happen after `commit` on a create?**
`refresh`. The database assigned the id. Until you refresh, `row.id` can still be `None`, and the response model fails. That failure is a 500 on a row that was actually saved.

**How do you page?**
`offset` and `limit` as query params with bounds, `limit` at most 100, so `?limit=100000` is 422. Offset is simple and gets slow on large tables, because the database still walks the skipped rows. A cursor, "ids after this id," stays fast. Name that limitation if they ask you to scale it.

**What is an N+1?**
The list query loads 50 orders, then each order loads its customer with another query. Fifty-one round trips. Load the relation in the list query, `selectinload` in SQLAlchemy, or join. You notice it by counting queries, not by reading the route once.

---

## Auth

**Walk through login.**
`POST /token` reads a form, `OAuth2PasswordRequestForm`, not JSON, because that is what the docs' Authorize button sends. I check a salted slow hash, scrypt or bcrypt, with `compare_digest`. I return a JWT with `sub` and `exp`, signed HS256 with a secret from the environment. Later requests send `Authorization: Bearer`. A dependency decodes it and returns the username. The route never parses the header itself.

**What goes in the token?**
The subject and the expiry. Not the password, not the secret, not a role you are unwilling to have the client read. A JWT is signed, not encrypted. Anyone holding it can read the payload. The signature proves we created it and nobody edited it.

**Why `algorithms=["HS256"]`?**
If you let the token name the algorithm, a caller can switch it. I accept only the algorithm I sign with.

**Missing token: 401 or 422?**
With `OAuth2PasswordBearer`, 401. A missing credential is an auth failure. A required `Header()` parameter is 422, because FastAPI treats it as part of the shape. Know which one you used. They produce different bodies, and a client handles them differently.

**Access token and refresh token.**
The access token is short, 15 to 30 minutes, and the server does not store it. Logging out means waiting for `exp`, unless you keep a denylist. The refresh token is stored, so it can be revoked, and it is exchanged for a new access token. Put the refresh token in an HttpOnly cookie if the client is a browser. Do not put it where JavaScript reads it.

**Where does the secret live?**
In the environment, read once into a settings object, injected with `Depends`. Tests replace it with `dependency_overrides` and clear the override in a `finally`, or the next test passes for the wrong reason. A key written in `auth.py` is a key in git. Rotate it.

---

## The edges they ask about

**CORS. curl works, the browser does not.**
The browser refuses to let a page on one origin read a response from another until the API allows that origin. curl is not a browser and skips the check. `CORSMiddleware` with the real origin listed. `allow_origins=["*"]` together with credentials is rejected by the browser, so a logged-in frontend cannot use a wildcard.

**Middleware or a dependency?**
Middleware wraps every request and sees it on the way in and the way out. Use it for CORS, request ids, and timing. A dependency runs for the routes that ask, and it can return a value. Use it for auth and the database session.

**Background task or a queue?**
`BackgroundTasks` runs after the response, in the same process, with no retry. A receipt email is fine. A payment, or anything you cannot lose in a crash, goes on a real queue. Doing the email before the `return` makes the client wait on a mail server, and a mail failure turns a saved order into a 500.

**How do you accept a file?**
`UploadFile` on an `async def` route. The client sends multipart, not JSON. `await file.read()`. Check the content type and the size before you do expensive work. The filename is chosen by the client. Never use it as a path on disk.

**How do you test a route?**
`TestClient` calls the app in-process. Assert the status and the JSON for the 201, the 404, and the 422. Swap the database and the settings through `dependency_overrides`. Do not point tests at the database you develop on, and do not treat a print statement as a test.

**How do you find a hung API?**
If one request is slow, look at that query. If every request is slow and the route is `async def`, something is blocking the loop: a sync database call, `requests`, `time.sleep`. Move that call to a `def` route or to a thread, or switch to an async driver. Two workers hiding the problem is not the fix.

---

## Design an items API, out loud

They say "design a small items API." Say this in order, and do not open a file.

1. `POST /items` takes `ItemIn` with name and price. It returns `ItemOut` with the new id. Status 201.
2. The table row starts `sold=False`. The client cannot send `sold` or `id`, because those fields are not on `ItemIn`.
3. `GET /items` takes `offset` and `limit`, both bounded. `limit=10000` is 422.
4. `GET /items/{item_id}` is 404 when the id parses and the row is missing, and 422 when the id is not an int.
5. `PATCH` applies `model_dump(exclude_unset=True)`, then commits and refreshes.
6. `DELETE` returns 204 and no body.
7. Writes require a bearer token. No token or a bad token is 401. Someone else's row is 403.
8. The session comes from a `yield` dependency. Tables are created in the lifespan. The secret is in the environment.
9. `TestClient` covers create, read, missing, bad type, and missing token.

If they ask what you would add next: a cursor instead of offset, an idempotency key on POST, and the refresh token. You do not add a queue, a cache, and Kubernetes to a design this size.

---

## A thirty-minute drill

1. Draw the request on paper: Uvicorn, routing, dependency, validation, function, response model. Say which box returns 422 and which returns 401.
2. Write `ItemIn`, `ItemOut`, and one POST route from memory. Include `status_code=201` and `response_model`.
3. Say 400, 401, 403, 404, 409, and 422 with one example each, without the table.
4. Explain why `requests.get` inside `async def` is worse than the same call inside `def`.
5. Give the items-API walk once, out loud, in under two minutes.
