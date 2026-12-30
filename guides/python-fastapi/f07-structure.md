# Routers, lifespan, and layout

A real app is not one `main.py` with forty routes. Related routes live on a router, startup work lives in the lifespan, and `main.py` only builds the app and mounts the pieces.

## 1. A router is a group of routes

```python
# routes/items.py
from fastapi import APIRouter

router = APIRouter(prefix="/items", tags=["items"])

@router.get("")
def list_items():
    return [{"id": 1, "name": "Pen"}]

@router.get("/{item_id}")
def read_item(item_id: int):
    return {"id": item_id}
```

```python
# main.py
from fastapi import FastAPI
from routes.items import router as items_router

app = FastAPI()
app.include_router(items_router)
```

`prefix="/items"` means the paths in this file are `/items` and `/items/{item_id}`. `tags` groups them in `/docs`. `include_router` is the mount. Forgetting it is a working file that 404s on every path, because nothing registered those functions.

```flow
Import main | include_router copies the routes onto the app
GET /items/1 | prefix + path selects read_item
No include | The function exists and the path does not
```

## 2. Lifespan runs once per process

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("startup: create tables, open clients")
    yield
    print("shutdown: close clients")

app = FastAPI(lifespan=lifespan)
```

Code before `yield` runs when the process starts, before the first request. Code after `yield` runs when the process stops. Tables, connection pools, and HTTP clients belong here. They do not belong inside a route, where they would be created on every call.

`@app.on_event("startup")` is the old way. It still runs. Write `lifespan` in new code, because the event hooks are on the way out and you can only have one lifespan.

## 3. A layout you can say out loud

```text
app/
  main.py            # FastAPI(), lifespan, include_router. Almost no routes.
  database.py        # engine and get_session
  settings.py        # reads the environment once
  models/
    item.py          # table, ItemIn, ItemOut
  routes/
    items.py         # the router
  services/
    pricing.py       # work that is not HTTP
tests/
  test_items.py
```

A route function should check the request, call one service, and return. The service does not import `Request` and does not know the status code. That split is what makes the service testable without HTTP.

## 4. Names that show up in the docs

```python
app = FastAPI(title="Items API", version="1.0.0")
```

`title` and `version` land in `/docs` and in `openapi.json`. A route can override its status and its response model, and those land there too. The docs are a view of this code. Treat a mismatch between the docs and the handler as a bug in the signature, not in the docs page.

## Say this

"Routes live on an APIRouter with a prefix, and main.py only includes routers and owns the lifespan. Startup work runs once per process, before the first request. A route calls a service; the service does not know about HTTP."

## Mistake to avoid

Creating the database engine inside the route function. You open a new pool on every request and never close the old one. Create it in `database.py` and start it from the lifespan.
