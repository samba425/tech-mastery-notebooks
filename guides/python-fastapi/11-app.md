# The rest of the framework

The projects use routers, lifespan, dependencies, and an API key. Interviews also ask about the pieces those apps do not use yet. Each one below is a small, complete pattern.

## A dependency that opens and closes

```python
from fastapi import Depends, FastAPI

app = FastAPI()

def get_session():
    session = {"open": True}
    try:
        yield session
    finally:
        session["open"] = False

@app.get("/books")
def list_books(session: dict = Depends(get_session)):
    return {"open": session["open"]}
```

Code before `yield` runs first. The route runs. Code after `yield` runs even when the route raises. That is why `get_session` in Rangmanch closes the database session. A dependency that only `return`s cannot run cleanup.

You can depend on a dependency. Kitab’s create route depends on both `get_session` and `verify_api_key`. Put a dependency on the router when every route in that file needs it:

```python
router = APIRouter(prefix="/books", dependencies=[Depends(verify_api_key)])
```

Do that only when the whole group is private. Kitab’s list route is public, so the key stays on the write functions.

## CORS, when a browser calls you

A page on another origin cannot read your JSON until you allow it.

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

`allow_origins=["*"]` with credentials is rejected by browsers. Name the origin. Middleware runs around every request: before the route, and again on the way out.

## A file upload

Netra’s `POST /analyse` is this shape.

```python
from fastapi import UploadFile

@app.post("/analyse")
async def analyse(file: UploadFile):
    data = await file.read()
    return {"filename": file.filename, "bytes": len(data)}
```

Store the bytes under a generated id. Do not use `file.filename` as the path on disk. A client can send `../../etc/passwd`.

## Work the response does not wait for

```python
from fastapi import BackgroundTasks

def send_receipt(order_id: int):
    print("receipt", order_id)

@app.post("/orders", status_code=201)
def create(tasks: BackgroundTasks):
    tasks.add_task(send_receipt, 1)
    return {"id": 1}
```

The client gets the JSON, then `send_receipt` runs. If that work must survive a crash or be retried, use a queue, not `BackgroundTasks`. Vakeel avoids the problem by making analysis a second request the client calls on purpose.

## Settings

```python
import os
from pydantic import BaseModel

class Settings(BaseModel):
    api_key: str

def get_settings() -> Settings:
    return Settings(api_key=os.environ["API_KEY"])
```

Missing `API_KEY` crashes at startup. That is better than a key written in `auth.py` or in the RAG route. `.env` is for your machine. It stays out of git.

## API key versus a login

Kitab checks one shared key. Anyone with the key is the same person. A login issues a token after a password check. The client sends `Authorization: Bearer <token>`. The token carries who they are and when it expires. Use a shared key for a server you control calling your API. Use a token when people log in. You do not need a full OAuth server to say that sentence.

## Tests can replace a dependency

```python
from fastapi.testclient import TestClient

def test_list(client):
    response = client.get("/books")
    assert response.status_code == 200
```

Override `get_session` in tests so you do not need the real database. Override `verify_api_key` so a test can pass the gate. Assert one status code per promise: 201, 401, 404, 422.

```layers
Depends yield | Open, run the route, always close
Router dependency | Locks every route on that router
Middleware | Runs around all routes. CORS is one.
UploadFile | Bytes plus a client filename you must not trust
BackgroundTasks | After the response. Not a durable queue.
Settings | Environment at startup. No key in the file.
Token | Who the person is. An API key is only a shared secret.
```

```flow
Browser on another port | Needs CORS or the response is hidden
Request enters middleware | Then dependencies
yield session | Route uses it
Route returns | Dependency closes the session
Background task | Runs after the JSON is sent
TestClient | Same path, with dependencies replaced
```

## You can stop when you can do this without notes

Explain a request through path, query, body, and header. Name 200, 201, 400, 401, 404, and 422 with an example from these apps. Show a dependency that closes a session. Say why `async def` plus a blocking database call is a problem, and why the RAG key cannot live in the file. Build one route and one `TestClient` test for it.

Data science, Django, and deployment to a cluster are other courses. They are not required to be confident in this one.
