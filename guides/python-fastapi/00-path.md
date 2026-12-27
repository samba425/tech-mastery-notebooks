# How a request becomes JSON

FastAPI is a Python library that turns a function into an HTTP endpoint. You write a function that accepts Python values and returns Python values. FastAPI reads the HTTP request, builds those values, calls you, and turns what you return into JSON. Uvicorn is the program that listens on a port and hands each connection to FastAPI. Pydantic is the library that checks the values.

Those are three different jobs. Mixing them up is why the framework feels vague.

```layers
Browser or curl | Sends an HTTP request
Uvicorn | Accepts the connection and reads the HTTP bytes
FastAPI | Finds the function for that method and path
Pydantic | Builds and checks the inputs from the type hints
Your function | Runs only if the inputs were valid
JSON encoder | Turns the return value into bytes
Client | Reads a status code and a body
```

```flow
Client sends GET /menu/1 | Method, path, headers, maybe a body
Uvicorn | Speaks HTTP so your function does not
Router | @app.get("/menu/{item_id}") matches this call
item_id: int | "1" becomes the integer 1. "abc" stops here.
Function | Looks up the item and returns a dict or a model
Response | Status 200 and JSON, or 404 if you raised
```

## A complete first app

This is the whole framework in one file. Everything later is an extra box on this picture.

```python
from fastapi import FastAPI
import uvicorn

app = FastAPI(title="Order service")

@app.get("/")
def read_root():
    return {"message": "Welcome to the order service", "status": "healthy"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
```

Read it in the order Python runs it.

`FastAPI()` builds the application object. Nothing is listening yet. The object is a registry of routes plus the machinery that will parse requests.

`@app.get("/")` is a decorator. It runs when Python loads the file, not when a request arrives. It means: when a GET for `/` comes in, call `read_root`. The function exists as a route before anyone connects.

`read_root` returns a dict. You do not build an HTTP string. FastAPI serializes the dict, sets `Content-Type: application/json`, and sends status 200 unless you said otherwise.

`uvicorn.run("main:app", ...)` starts the process. The string means “import the module `main` and use the variable named `app`.” `reload=True` restarts that process when you save a file. Use it on your machine. A deployed process does not use reload.

From the shell, which is the command you should remember:

```bash
uvicorn main:app --reload --port 8000
```

Then open `http://127.0.0.1:8000/docs`. That page is generated from the decorators and the type hints. You did not write HTML for it. `/redoc` is the same contract in a different layout. `/openapi.json` is the machine-readable description.

## What you declare, and what you do not

| You write | FastAPI does |
| --- | --- |
| The path and the method | Matches the incoming request to one function |
| Type hints on parameters | Parses path, query, body, and headers into those types |
| A Pydantic model | Rejects a bad body with 422 before your function runs |
| `return` a dict or a model | Encodes JSON and picks 200 |
| `raise HTTPException` | Sends the status and the detail you chose |
| `response_model` | Checks and documents what you send back |

You do not write the socket code, the JSON parser, or the docs page.

## Path, query, and body

These three are the ways data enters a route. The place you declare the parameter decides where FastAPI looks.

```python
from fastapi import FastAPI, Query, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()

class OrderIn(BaseModel):
    item: str = Field(min_length=1, max_length=80)
    qty: int = Field(ge=1, le=20)

@app.get("/menu/{item_id}")
def get_item(item_id: int):
    if item_id != 1:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return {"id": item_id, "name": "Masala Chai", "price": 30}

@app.get("/menu")
def list_menu(category: str | None = Query(default=None)):
    items = [{"id": 1, "name": "Masala Chai", "category": "chai"}]
    if category is None:
        return {"count": len(items), "items": items}
    found = [item for item in items if item["category"] == category]
    return {"count": len(found), "items": found}

@app.post("/orders", status_code=201)
def create_order(order: OrderIn):
    return {"item": order.item, "qty": order.qty}
```

`item_id` sits inside `{}` in the path, so it comes from the URL. FastAPI converts it to `int`. `/menu/abc` is 422 and `get_item` never runs, because `abc` is not an int.

`category` is not in the path. `Query(default=None)` means it comes from `?category=chai`, and it may be omitted. Omit it and the function receives `None`.

`order: OrderIn` is a Pydantic model and it is not a path or query parameter, so FastAPI reads a JSON body. `{"item": "", "qty": 0}` fails `Field` and is 422. Your function does not see it.

`status_code=201` is for “a row was created.” The default is 200, which means “here is the thing.” Use 201 when the call created something.

```layers
Path /menu/1 | Identifies one resource
Query ?category=chai | Filters a collection
JSON body | The document to create
Field(ge=1) | A bad qty is 422 before the function
HTTPException 404 | The shape was fine and the row is not there
201 | The create succeeded
```

## Status codes you will use

| Code | When you send it | Example |
| --- | --- | --- |
| 200 | The call worked and here is the body | List the menu |
| 201 | Something was created | `POST /orders` |
| 204 | It worked and there is no body | A delete with nothing to show |
| 400 | The JSON was valid and the values break a rule | A trip whose end date is before the start |
| 401 | The credential is missing or wrong | A bad API key |
| 403 | We know who you are and you still may not | A user touching someone else’s row |
| 404 | The shape was fine and that row is not there | Menu item 99 |
| 422 | The shape was wrong | `/menu/abc`, qty 0, a missing required field |
| 500 | A bug in your code, or a failure you did not catch | A crash inside the function |

Pydantic writes the 422 body and names the field. You write 400 and 404 yourself with `HTTPException`. A 500 means you did not handle the failure.

## Response model

Returning a dict is enough for JSON. `response_model` adds a contract.

```python
class MenuItem(BaseModel):
    id: int
    name: str
    price: float

@app.get("/menu/{item_id}", response_model=MenuItem)
def get_item(item_id: int):
    return {"id": item_id, "name": "Masala Chai", "price": 30, "secret": "nope"}
```

The client does not receive `secret`. Extra keys are dropped. If you forget `price`, the response fails, and that failure is yours: a 500, not a 422. 422 is for the client’s bad input. A broken response is a broken function.

Use one model for input and another for output when the client must not set `id` or see a private field. `OrderIn` has `item` and `qty`. The stored row also has `id`. Those are different classes on purpose.

## Routers, so main.py stays a list

When you have more than a few routes, put them in another file.

```python
from fastapi import APIRouter, FastAPI

router = APIRouter(prefix="/orders", tags=["orders"])

@router.get("/")
def list_orders():
    return []

app = FastAPI()
app.include_router(router)
```

`prefix` is glued on the front, so this function serves `GET /orders/`. `tags` groups it on the docs page. `main.py` creates the app, includes routers, and does not contain every function. Rangmanch, Dabbawala, Kitab, and Yatra are built this way.

## Dependencies

A dependency is a function FastAPI calls for you before the route, and after it if you use `yield`.

```python
from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI()

def get_session():
    session = {"open": True}
    try:
        yield session
    finally:
        session["open"] = False

def verify_api_key(x_api_key: str = Header()):
    if x_api_key != "secret":
        raise HTTPException(status_code=401, detail="Invalid API Key")
    return x_api_key

@app.post("/orders", status_code=201)
def create_order(
    session: dict = Depends(get_session),
    api_key: str = Depends(verify_api_key),
):
    return {"open": session["open"]}
```

You never call `get_session()` yourself. FastAPI calls it, passes the result in, and runs the code after `yield` when the route is done. That is how a database session gets closed. If `verify_api_key` raises, `create_order` does not run.

A missing `x-api-key` header is 422, because the header was declared required and it was not there. A present but wrong key is 401, because your function rejected it.

## Startup is not a request

Tables, clients, and settings are created when the process starts.

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("create tables here")
    yield
    print("process is stopping")

app = FastAPI(lifespan=lifespan)
```

Code before `yield` runs once at startup. Code after `yield` runs once at shutdown. No user is waiting. Doing that work inside the first request makes the first caller pay for it, and you will forget it on the second worker.

## Async, in one rule

Use `async def` and `await` when the function waits on the network and the thing it calls is also async. `asyncio.gather` runs those waits together.

Use a normal `def` when the body calls blocking code, such as the SQLite sessions in Rangmanch. FastAPI runs a normal `def` route in a threadpool. Calling blocking code directly inside `async def` stalls every other request on that worker.

`await` inside a normal `def` is a syntax error.

## Errors you raise, and errors you convert

`HTTPException` is already an HTTP response. FastAPI catches it.

Your own exception does nothing until you register a handler:

```python
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

class PinCodeNotFoundError(Exception):
    def __init__(self, pincode: str):
        self.pincode = pincode

app = FastAPI()

@app.exception_handler(PinCodeNotFoundError)
async def not_found(request: Request, exc: PinCodeNotFoundError):
    return JSONResponse(status_code=404, content={"pincode": exc.pincode})
```

Registering the wrong handler is a real bug. If the “invalid format” error is attached to the “not found” function, the client gets 404 for a code that was never a lookup. The status code is chosen inside the handler, not by the class name.

## What the later lessons are

The lessons after the Python pages take this picture apart using the apps in the fastapi folder.

| Lesson | The new box |
| --- | --- |
| One request | The foundation app, line by line, with the request moving through each step |
| Chai menu and pincode | Path, query, body, 404, and a handler registered on the wrong error |
| Rangmanch and Dabbawala | Startup, SQLModel, routers, paging, patch |
| Kitab | Which routes are public, and an API key dependency |
| Yatra | `asyncio.gather`, a cache, and a streamed response |
| RAG, vision, contracts | A service behind the route, uploads, and secrets |
| Inputs and status codes | The full map, practiced |
| Dependencies and the rest | CORS, files, background work, settings, tokens |
| Test and run | `TestClient`, uvicorn, environment variables |
| Interview | Say one app from memory |

The Python lessons before those are the language this page assumes: types, collections, functions, slicing and JSON, classes, tracebacks, generators, decorators, and async.

You know this page when you can draw the seven layers at the top, write the first app without looking, and say why `/menu/abc` never enters the function.
