# FastAPI interview questions

Say the short answer first. Add the second sentence only if they nod. Every answer below is something you can point at in the earlier lessons.

## The framework

**What does FastAPI actually do?**
It maps a path and a method to a function, validates inputs from the type hints, and turns the return value into JSON. Uvicorn is the process that listens. Pydantic is the library that does the validation. FastAPI is the piece that connects them and generates the OpenAPI docs.

**What is the difference between FastAPI, Starlette, and Pydantic?**
Starlette is the ASGI toolkit: routing, requests, responses, middleware. FastAPI adds the dependency system, the validation, and the docs on top of Starlette. Pydantic checks data against types. You can use Pydantic with no web framework at all.

**Why is it fast?**
The speed people quote is mostly Starlette and the fact that endpoints are async-capable. Your route is not fast because the file says FastAPI. It is fast when it does not block the event loop and does not do avoidable work per request.

**Where do the docs come from?**
From the code. Path, types, `Query`, `Body`, and response models become an OpenAPI schema, served at `/openapi.json` and rendered at `/docs` and `/redoc`. There is no separate documentation step. A parameter missing from the docs is missing from the signature.

## Parameters and models

**Path parameter or query parameter?**
The path identifies one resource: `/items/3`. The query filters or pages a collection: `?page=2&q=pen`. A document to create is neither. It is a body, which means a Pydantic model parameter.

**What happens if the client sends `/items/abc` and `item_id` is `int`?**
422, and the function does not run. The body has `loc: ["path", "item_id"]`. I do not catch that myself.

**A parameter is declared `name: str` on a POST and the client sends JSON. Why is `name` missing?**
A bare `str` or `int` is a query parameter. The JSON was ignored. A body has to be a model, or annotated with `Body()`.

**Why `response_model` if you already return the right dict?**
It is a filter and a contract. Fields that are not on the model, such as a password, are dropped. A response that is missing a required field fails loudly. It is also what `/docs` advertises, so the client and the server agree.

**Why two or three Pydantic classes for one table?**
`ItemIn` is what the client may send, so it has no id and no server-owned flag. The table class is the row. `ItemOut` is what we are willing to return. One class for all three lets the client set the id or read a secret.

**What does `exclude_unset=True` do on a PATCH?**
It keeps only the fields the client actually sent. A body of `{"price": 30}` updates the price and leaves the name alone. Without it, the name is overwritten with the model's default.

## Status codes

**What is 422 versus 400 versus 404?**
422 is "this is not the shape I declared." 400 is "the shape is fine and the values break a rule," such as dividing by zero. 404 is "the shape is fine and that row is not here."

**What is 401 versus 403?**
401 is "I do not know who you are": missing token, bad token, bad password. 403 is "I know who you are and you still may not." Sending the user back to login fixes 401. It does not fix 403.

**What status does a create return? A delete?**
201 for a create, with the new resource in the body. 204 for a delete that has nothing to show, and then there must be no body.

**The client sent an email that is already registered. Which code?**
409. 400 is defensible. 200 with an error string is not.

## Dependencies and async

**What is `Depends`?**
A function FastAPI runs before the route, with the same validation as a route, whose return value is passed in. I use it for shared query params, a database session, and auth. I write `Depends(fn)`, not `fn()`, because FastAPI has to be the one that calls it.

**Why `yield` in a dependency?**
Code before `yield` opens the resource, the route runs, and the `finally` after `yield` closes it even when the route raises. A dependency that returns has already finished, so it cannot close anything.

**`def` route or `async def` route?**
`def` runs in a thread pool, so blocking code stays off the event loop. `async def` runs on the loop, and I only use it when I `await` an async database driver or HTTP client. `requests` or `time.sleep` inside `async def` stalls every other request on that worker.

**What does `asyncio.gather` buy you?**
Independent waits overlap. Two calls that each take 100 ms take about 100 ms together instead of 200 ms in sequence. It does nothing for CPU work.

## Data, auth, and the app

**How do you use a database session?**
One engine for the process, created at import and started in the lifespan. One session per request, from a dependency that yields it inside a `with` block. The route never opens the engine itself.

**How do you hash a password, and what goes in the token?**
A salted slow hash, `scrypt` or `bcrypt`, checked with `compare_digest`. The JWT carries `sub` and `exp` and is signed with a server secret. It is signed, not encrypted, so the payload is readable. The password never goes in it.

**Why does decoding specify `algorithms=["HS256"]`?**
Otherwise a token can name its own algorithm. I only accept the algorithm I sign with.

**Where does the secret live?**
In the environment, read once into a settings object, injected with `Depends`. Not in a source file. Tests replace that dependency through `dependency_overrides` and clear it afterwards.

**What is CORS and why does curl work when the browser does not?**
Browsers refuse to let a page on one origin read a response from another origin until the API allows that origin. curl is not a browser and does not ask. The fix is `CORSMiddleware` with the real origin listed. A wildcard plus credentials is rejected by the browser.

**Background task or a queue?**
`BackgroundTasks` runs after the response, in the same process, with no retry. Fine for sending a receipt. A payment, or anything that must survive a crash, goes on a real queue.

**How do you test a route?**
`TestClient` from `fastapi.testclient`, then assert the status code and the JSON. I test the 200, the 404, and the 422. I do not test by reading print statements.

**What breaks when you run two Uvicorn workers?**
Anything kept in a process-local dict: an in-memory cache, a rate-limit counter, a session store. Workers do not share memory. That state belongs in Redis or the database.

## A two-minute walk

When they say "design a small items API", say this in order:

1. `POST /items` takes `ItemIn` (name, price), returns `ItemOut` with the new id, status 201.
2. `GET /items?offset&limit` pages the list. Bounds on both, so `limit=10000` is 422.
3. `GET /items/{item_id}` returns 404 when the id parses and the row is missing, and 422 when the id is not an int.
4. `PATCH` applies `model_dump(exclude_unset=True)`.
5. Writes require a bearer token. No token or a bad token is 401. Someone else's row is 403.
6. The session comes from a `yield` dependency. Tables are created in the lifespan.
7. `TestClient` covers create, read, missing, and bad type.

That is the whole course, said as one API.

## How to practise

1. Close this page and write the items API from the walk above, in one file.
2. Hit it with `TestClient`: 201, 200, 404, 422, 401.
3. Say the status-code table out loud without looking.
4. Explain `def` versus `async def` with one sentence about the event loop.
5. Two days later, do it again without the notes.
