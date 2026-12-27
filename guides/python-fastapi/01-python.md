# Python you must be able to say out loud

FastAPI is a thin layer over ordinary Python. If these six ideas are shaky, the framework will feel like magic. None of them are framework features.

## 1. A function returns data, not text

```python
def read_root():
    return {"message": "Welcome to swiggy Order service", "status": "healthy"}
```

You return a dict. FastAPI turns it into JSON and sets `Content-Type: application/json`. You do not build the HTTP string yourself.

Say this: “My function returns a Python object. The framework serializes it.”

## 2. Types are checked at the boundary

```python
class MenuItem(BaseModel):
    id: int
    name: str
    price: float
    available: bool
```

`BaseModel` is Pydantic. If a client sends `"price": "free"`, the request dies with 422 before your function runs. If your function returns a price that is not a float, `response_model` rejects the response.

`str | None` means the value may be missing. That is the type of an optional query parameter:

```python
def get_menu(category: str | None = Query(None)):
    ...
```

## 3. A dict lookup versus a scan

Pincode lookup is a dict. The key is the code, the value is the location. `code in pincode_db` is a direct lookup.

The chai menu is a list of dicts. Finding one item is a scan:

```python
for item in menu_items:
    if item["id"] == item_id:
        return item
```

Say this: “A dict is the right store when I look up by one exact key. A list is fine when I filter. A database replaces both once the data has to survive a restart.”

## 4. `raise` jumps out. A handler shapes the JSON.

```python
raise HTTPException(status_code=404, detail=f"Menu item with id {item_id} not found")
```

`raise` stops the function. FastAPI catches `HTTPException` and sends that status and detail.

Your own exception does nothing until you register it:

```python
app.add_exception_handler(PinCodeNotFoundError, pincode_not_found_handler)
```

The handler returns a `JSONResponse`. That is a different object from `HTTPException`. You choose the status code inside the handler.

## 5. `async def` is a promise to wait without blocking the worker

```python
weather_data, places_data, currency_rates = await asyncio.gather(
    fetch_weather(...),
    fetch_places(...),
    fetch_currency_rates(...),
)
```

`await` means “this call talks to the network; let other requests run while I wait.” `asyncio.gather` starts the three waits together and continues when all three finish.

A `def` route (not `async def`) is run in a threadpool. Use that for SQLModel calls that block. Use `async def` when the body is `await` on network I/O. Mixing them carelessly is a common interview trap: `await` inside a normal `def` is a syntax error, and calling a blocking database inside `async def` stalls every other request on that worker.

## 6. `Depends` is a function FastAPI calls for you

```python
def create_book(
    book_data: BookCreate,
    session: Session = Depends(get_session),
    api_key: str = Depends(verify_api_key),
):
```

You never call `get_session()` or `verify_api_key()` yourself. FastAPI calls them, passes the results in, and, for a generator dependency, closes the session after the route returns.

Say this: “A dependency is setup and a gate. The route only runs if every dependency returns.”

```flow
Type hints | Tell FastAPI what to parse and what to check
Pydantic | Rejects a bad body with 422 before your code
raise | Leaves the function with an error
Handler | Turns that error into a status code and JSON
async and await | Overlap network waits
Depends | Runs setup and checks before the route body
```

## Check yourself

Close the page and write, from memory, a function that takes an optional `city: str | None` and raises 404 when the city is unknown. If you can do that without looking up the decorator, the rest of this course is mechanics on top of Python you already have.
