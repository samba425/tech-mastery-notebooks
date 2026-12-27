# Routes: Chai menu and pincode lookup

Two apps, two kinds of input. Chai menu reads the URL. Pincode lookup reads the URL and a JSON body.

## Chai menu — path and query

`GET /menu` returns every item. `GET /menu?category=chai` returns one category. `GET /menu/3` returns one item. Same resource, three URLs.

```python
@app.get("/menu", response_model=MenuResponse)
def get_menu(category: str | None = Query(None, description="Filter by chai, snack or combo")):
    if category:
        filtered = [item for item in menu_items if item["category"] == category.lower()]
        if not filtered:
            raise HTTPException(status_code=404, detail=f"No item found in category: {category}")
        return MenuResponse(count=len(filtered), items=filtered)
    return MenuResponse(count=len(menu_items), items=menu_items)
```

`category` is a query parameter because it is not inside the path braces. `item_id` in `/menu/{item_id}` is a path parameter. FastAPI converts it to `int`. A call to `/menu/abc` fails with 422, because `abc` is not an int, and your function never runs.

`response_model=MenuResponse` means the returned object must match `count` and `items`. `MenuResponse` also fills `status` with `"success"` when you omit it. That default lives on the model, not in the route.

```flow
GET /menu?category=chai | Query string arrives with the path
Match /menu | The path template has no braces, so this is not /menu/{item_id}
Read category | Query(None) supplies None when the key is absent
Filter the list | Keep dicts whose category equals chai
MenuResponse | Adds status, checks count and items
200 JSON | Or 404 if the filter is empty
```

Say this in an interview: “A path parameter identifies one resource. A query parameter filters a collection. A missing resource is 404. A value of the wrong type is 422.”

## Pincode — a body, and your own errors

`GET /pincode/{code}` looks up one code. `POST /pincode/bulk` accepts a list.

```python
class InvalidPinCodeError(Exception):
    def __init__(self, pincode: str, reason: str = "Invalid format"):
        self.pincode = pincode
        self.reason = reason
```

The route raises that class when the code is not six digits. A separate handler was written to return **400**:

```python
async def invalid_pincode_handler(request: Request, exc: InvalidPinCodeError):
    return JSONResponse(status_code=400, content={...})
```

Look at the registration in `main.py`:

```python
app.add_exception_handler(PinCodeNotFoundError, pincode_not_found_handler)
app.add_exception_handler(InvalidPinCodeError, pincode_not_found_handler)
```

Both exceptions use the **404** handler. `invalid_pincode_handler` is never attached. An input of `"12"` raises `InvalidPinCodeError`, and the client still gets 404 and the message “No location for pincode.”

That is the bug to describe. The fix is one line: register `InvalidPinCodeError` with `invalid_pincode_handler`.

The bulk route is the other shape. The body is a model, so FastAPI parses JSON before your function starts.

```python
@app.post("/pincode/bulk", response_model=BulkResponse)
def bulk_lookup(request: BulkRequest):
    ...
```

A missing code is not a failed request. The handler records it in `missing` and still returns 200, with `found` and `not_found` counts. That is a product choice: one bad code in a batch should not throw away the codes that worked.

```flow
POST /pincode/bulk | JSON body
Pydantic BulkRequest | 422 if the body is not a list of codes
Loop | Split codes into results and missing
BulkResponse | found, not_found, results, missing
200 | Partial success stays a success
```

## Order of the routes

`/pincode/bulk` is declared after `/pincode/{code}`. A request to `/pincode/bulk` is a POST, and `{code}` is only registered for GET, so the two do not collide. If both were GET, `bulk` would be captured as a code. Declare fixed paths before path-parameter paths when they share a method.
