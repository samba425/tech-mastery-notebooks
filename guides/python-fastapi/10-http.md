# Every way data enters a route

Each piece of the HTTP request has a place in the function signature. FastAPI decides which place from the type and the default. Guessing wrong is how a JSON body becomes a query string.

## The map

| You write | It reads |
| --- | --- |
| `item_id: int` in the path `/{item_id}` | The path |
| `category: str \| None = Query(None)` | `?category=` |
| `order: OrderIn` where `OrderIn` is a `BaseModel` | The JSON body |
| `x_api_key: str = Header()` | The header `x-api-key` |
| `agree: bool = Form()` | A form field |
| `file: UploadFile` | A file in a multipart body |

A bare `question: str` on a POST, as the RAG route does, is a **query** parameter. Wrap it in a model when you want JSON.

```python
from pydantic import BaseModel, Field
from fastapi import FastAPI, Query, Header, HTTPException

class OrderIn(BaseModel):
    item: str = Field(min_length=1)
    qty: int = Field(ge=1, le=20)

app = FastAPI()

@app.post("/orders", status_code=201)
def create(order: OrderIn, x_request_id: str | None = Header(default=None)):
    return {"item": order.item, "qty": order.qty, "request_id": x_request_id}
```

`status_code=201` means created. The default is 200, which is wrong for a create if you want to be precise. Clients and interviews both notice.

## Status codes you will actually use

| Code | Say this |
| --- | --- |
| 200 | The request worked and here is the body |
| 201 | A row was created |
| 204 | It worked and there is no body |
| 400 | The JSON was valid and the values break a rule. Yatra’s backwards dates. |
| 401 | The credential is missing or wrong. Kitab’s API key. |
| 403 | We know who you are and you still may not |
| 404 | The shape was fine and that row is not there |
| 422 | The shape was wrong. Failed `Field` checks, a bad int in the path, a missing required header |
| 500 | Your bug, or a dependency you did not catch |

Pydantic writes the 422 body. It names the field. You do not build that JSON.

```layers
Path | Which resource
Query | How to filter or page the collection
Body | The document to create or replace
Header | Auth and request ids, not business data
422 | The declaration rejected the request
400 | Your domain rule rejected it
Handler | Your function only runs after the above pass
```

```flow
Read the signature | Path, query, body, header
Pydantic | 422 if a field fails
Domain if | 400 if the dates are backwards
Missing row | 404
Success | 200 or 201 and a response model
```

## Do this once

Add `status_code=201` to a create route in your head for Kitab’s `POST /books`, and say which code you return for a bad key (401), a missing book (404), and a qty of 0 (422).
