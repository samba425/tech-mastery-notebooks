# Dependencies

`Depends` runs a function before your route and passes the result in. Shared query params, a database session, and an auth check are all the same mechanism. The route stays small because the repeated work has a name.

## 1. Share parameters

```python
from fastapi import Depends, FastAPI

app = FastAPI()

def common_params(q: str | None = None, page: int = 1):
    return {"q": q, "page": page}

@app.get("/search")
def search(params: dict = Depends(common_params)):
    return params
```

`GET /search?q=pen&page=2` returns `{"q": "pen", "page": 2}`. `GET /search` returns `{"q": null, "page": 1}`.

FastAPI reads `common_params` the same way it reads a route: `q` and `page` are query parameters, they show up in `/docs`, and a bad `page` is 422. `Depends` does not hide them.

## 2. yield runs cleanup after the route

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

Order of one request:

```flow
Before yield | Open the session
Route | list_books runs and sees open=True
After yield | The finally block closes it, even if the route raised
```

A dependency that `return`s cannot do this. The function is over before the route finishes, so there is no place to put the close. Database sessions, files, and locks use `yield` for that reason.

## 3. A dependency can stop the route

```python
from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI()

def verified(x_api_key: str = Header()):
    if x_api_key != "secret":
        raise HTTPException(status_code=401, detail="Bad API key")
    return x_api_key

@app.post("/items")
def create_item(key: str = Depends(verified)):
    return {"created": True}
```

No `x-api-key` header is **422** (a required header was missing). The wrong key is **401**, and `create_item` does not run. A missing header and a wrong key are different failures. Do not collapse them into one.

`Header()` turns `x_api_key` into the header `x-api-key`. Underscores become hyphens.

## 4. Put it on the router when every route needs it

```python
from fastapi import APIRouter, Depends

router = APIRouter(prefix="/items", dependencies=[Depends(verified)])
```

Every route on that router now requires the key, including the ones you add later. Do this only when the whole group is private. A public `GET /items` must not live on a router whose dependency returns 401.

Dependencies can depend on dependencies. `create_item` can ask for `get_session` and `verified`, and `get_session` can itself `Depends` on a setting. FastAPI builds the chain and runs each one once per request.

## 5. Depends() with no call of your own

You write `Depends(verified)`, not `verified()`. FastAPI calls it, so that it can read the parameters, cache the result for this request, and run the `finally` after the response. Calling it yourself skips all of that.

## Say this

"Depends runs a function before the route and injects the result. yield is how that function closes a session afterwards. Raising HTTPException inside it is how auth rejects the request before my function runs."

## Mistake to avoid

Opening a session in the route and closing it on the happy path only. An exception skips the close. The `finally` after `yield` runs either way.
