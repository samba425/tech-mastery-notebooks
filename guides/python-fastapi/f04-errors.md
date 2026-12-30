# Status codes and errors

Every response makes a promise with its status code. Validation failures already have one (422). The codes you raise yourself are for rules Pydantic cannot see.

## The codes you will actually use

| Code | When you send it | Example |
| --- | --- | --- |
| 200 | The call worked and here is the body | List items |
| 201 | Something was created | `POST /items` |
| 204 | It worked and there is no body | A delete with nothing to show |
| 400 | The JSON was valid and the values break a rule | Divide by zero, an end date before the start when you chose not to model it |
| 401 | The credential is missing or wrong | A bad API key or an expired token |
| 403 | We know who you are and you still may not | A user touching someone else's row |
| 404 | The shape was fine and that row is not there | Item 99 |
| 409 | The request conflicts with current state | An email that is already registered |
| 422 | The shape was wrong | `/items/abc`, a missing required field, `qty: 0` when `ge=1` |
| 500 | A bug, or a failure you did not catch | A crash inside the function |

You do not return 422 yourself. Pydantic already did, and its body names the field. Raising 400 for a bad type hides that detail and fights the framework.

## 1. Raise HTTPException for a rule you own

```python
from fastapi import FastAPI, HTTPException

app = FastAPI()

@app.get("/divide/{a}/{b}")
def divide(a: int, b: int):
    if b == 0:
        raise HTTPException(status_code=400, detail="Division by zero is not allowed")
    return {"result": a / b}
```

| Call | Result |
| --- | --- |
| `GET /divide/10/2` | `{"result": 5.0}` |
| `GET /divide/10/0` | **400** `{"detail": "Division by zero is not allowed"}` |
| `GET /divide/10/x` | **422**, because `x` is not an `int`. The `if` never runs |

`detail` becomes the JSON body. A missing row is the same shape with 404:

```python
ITEMS = {1: {"id": 1, "name": "Pen"}}

@app.get("/items/{item_id}")
def read_item(item_id: int):
    item = ITEMS.get(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail=f"Item {item_id} not found")
    return item
```

```flow
Type check | /divide/10/x dies as 422. The function does not run
Your rule | /divide/10/0 is a real int and still illegal, so you raise 400
Missing row | The id parsed, and the dict has no such key, so 404
Success | Return the value and let the status stay 200
```

## 2. 204 has no body

```python
from fastapi import FastAPI, Response, status

app = FastAPI()

@app.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(item_id: int):
    return Response(status_code=status.HTTP_204_NO_CONTENT)
```

Do not `return {"ok": True}` with status 204. Clients are allowed to ignore a body on 204, and some will reject the response.

`status.HTTP_404_NOT_FOUND` and `404` are the same number. The constant is harder to mistype.

## 3. One handler for an error you raise in many places

```python
from fastapi.responses import JSONResponse

class NotFound(Exception):
    def __init__(self, what: str):
        self.what = what

@app.exception_handler(NotFound)
def not_found_handler(request, exc: NotFound):
    return JSONResponse(status_code=404, content={"detail": exc.what})
```

Raise `NotFound("Item 99")` from any route. The handler is the only place that picks 404. Register it on the exception you actually raise. Registering a bad-input error on the 404 handler is how a 400 becomes a 404, and callers cannot tell "bad id" from "no such row".

## 4. Decide the code before you write the route

Ask three questions, in this order:

1. Did the types and field rules fail? **422.** Stop. Do not add an `if`.
2. Is the document valid, but illegal for this domain? **400** or **409**.
3. Did we look it up and it is not there? **404.**

Auth has its own two: missing or bad credential is **401**, and a good credential aimed at the wrong row is **403**.

## Say this

"422 is a shape error and Pydantic writes it. 400 is a valid document that breaks a rule. 404 is a valid id that does not match a row. 401 is a bad credential, 403 is a good credential without permission."

## Mistake to avoid

Catching every exception and returning 200 with `{"error": "..."}`. The status code is how a client decides whether to retry, fix the request, or sign in again. A 200 that means failure trains the client to ignore status codes.
