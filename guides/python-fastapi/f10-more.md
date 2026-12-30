# CORS, files, background work, and settings

These four show up the moment a browser, an upload, an email, or a second environment arrives. Each one is a few lines, and each one has a wrong version that interviews look for.

## 1. CORS, when a browser calls you

A page on `http://localhost:3000` that calls `http://127.0.0.1:8000` is a different origin. The browser asks permission before it lets the page read the JSON.

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

`curl` never sends that check. A failing browser call with a working curl is almost always CORS. Name the origin. `allow_origins=["*"]` together with credentials is rejected by browsers, so a logged-in frontend cannot use a wildcard.

Middleware wraps every request: it runs before the route and again on the way out. A dependency runs for the routes that ask for it. Use middleware for something that applies to the whole app, and a dependency for something a route needs a value from.

## 2. A file upload

```python
from fastapi import FastAPI, UploadFile

app = FastAPI()

@app.post("/analyse")
async def analyse(file: UploadFile):
    if file.content_type not in ("image/png", "image/jpeg"):
        raise HTTPException(status_code=400, detail="Send a png or a jpeg")
    data = await file.read()
    return {"filename": file.filename, "bytes": len(data)}
```

The client sends `multipart/form-data`, not JSON. `UploadFile` spools to disk once the file is large, so you do not have to hold it all in memory. `await file.read()` is the async read. A route that does this is `async def`.

Check the type and the size before you do expensive work. The filename is chosen by the client. Do not use it as a path on your disk.

## 3. Work that can happen after the response

```python
from fastapi import BackgroundTasks, FastAPI

app = FastAPI()

def send_receipt(email: str, item: str) -> None:
    print(f"mail {email} about {item}")

@app.post("/orders", status_code=201)
def create_order(email: str, item: str, background: BackgroundTasks):
    background.add_task(send_receipt, email, item)
    return {"item": item, "status": "created"}
```

`add_task` runs after the response is sent, in the same process. The client is not waiting for the email. If the process dies, the task dies with it, and there is no retry. That is fine for a receipt. It is the wrong tool for a payment or anything you cannot lose. Those go on a queue.

`email` and `item` here are query parameters, because they are plain types. A real order would be a body model, and you would pass `order.email` into the task.

## 4. Settings come from the environment, once

```python
import os
from functools import lru_cache
from fastapi import Depends, FastAPI

app = FastAPI()

class Settings:
    def __init__(self):
        self.database_url = os.environ["DATABASE_URL"]
        self.secret_key = os.environ["SECRET_KEY"]

@lru_cache
def get_settings() -> Settings:
    return Settings()

@app.get("/health")
def health(settings: Settings = Depends(get_settings)):
    return {"database": settings.database_url.startswith("sqlite")}
```

`lru_cache` means the environment is read on the first call and reused. A missing variable raises `KeyError` at startup instead of halfway through a request, as long as something calls `get_settings()` from the lifespan too.

Tests replace it without touching the real environment:

```python
app.dependency_overrides[get_settings] = lambda: Settings()
```

Build a `Settings` from the test's own values inside that lambda. `dependency_overrides` is how you swap the database and the auth dependency in tests as well. Remember to clear it afterwards: `app.dependency_overrides.clear()`.

Pydantic's version of this class is `BaseSettings` from the `pydantic-settings` package. Same idea, with types and defaults declared as fields. Either one is a good answer. "I read `os.environ` inside the route" is not.

## Say this

"CORS is middleware for browser origins, and a wildcard does not combine with credentials. UploadFile is the multipart body. BackgroundTasks runs after the response in-process, so I do not use it for work I cannot lose. Settings are read once from the environment and injected, and tests override that dependency."

## Mistake to avoid

Doing the email send inside the route, before the `return`. The client waits on a mail server, and a mail failure turns a successful order into a 500.
