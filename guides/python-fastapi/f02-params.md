# Path and query parameters

FastAPI reads a parameter from the path or from the query string, then checks it against the type you wrote. If the check fails, your function never runs.

## 1. Path identifies one resource, query filters a collection

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/items/{item_id}")
def read_item(item_id: int, q: str | None = None):
    return {"item_id": item_id, "query": q}
```

| Call | Result |
| --- | --- |
| `GET /items/3` | `{"item_id": 3, "query": null}` |
| `GET /items/3?q=phone` | `{"item_id": 3, "query": "phone"}` |
| `GET /items/abc` | **422**. `abc` is not an `int`. `read_item` does not run |

`item_id` is in the path because the URL names one item. `q` is a query parameter because it has a default, so it is optional, and it is not a path name. `str | None = None` means "missing is allowed, and missing arrives as `None`".

```flow
Read the signature | item_id is in the path, q has a default so it is a query param
Convert | "3" becomes the int 3
Fail the type | "abc" cannot be an int, so 422
Call the function | Only after both values are valid
```

## 2. The 422 body names the field

`GET /items/abc` returns JSON like this. You do not write it. Pydantic does.

```json
{
  "detail": [
    {
      "type": "int_parsing",
      "loc": ["path", "item_id"],
      "msg": "Input should be a valid integer",
      "input": "abc"
    }
  ]
}
```

`loc` tells you where: `path`, then the parameter name. A bad query looks like `["query", "page"]`. Learn to read this body. It is the whole debugging tool.

## 3. Bounds belong in the declaration

```python
from typing import Annotated
from fastapi import FastAPI, Path, Query

app = FastAPI()

@app.get("/items/{item_id}")
def read_item(
    item_id: Annotated[int, Path(ge=1)],
    q: Annotated[str | None, Query(max_length=20)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    size: Annotated[int, Query(ge=1, le=100)] = 20,
):
    return {"item_id": item_id, "q": q, "page": page, "size": size}
```

| Call | What happens |
| --- | --- |
| `GET /items/0` | 422, because `ge=1` failed |
| `GET /items/5?size=500` | 422, because `le=100` failed |
| `GET /items/5?page=2&size=20` | `{"item_id": 5, "q": null, "page": 2, "size": 20}` |

`Annotated[int, Query(ge=1)]` is the current way to attach a rule without hiding the type. The older form `page: int = Query(default=1, ge=1)` still works. Write `Annotated` in new code, and be able to read both.

Same idea for a list: `tags: Annotated[list[str], Query()] = []` reads `?tags=a&tags=b` as `["a", "b"]`.

## Path, query, or neither

| The value | Where it goes | Why |
| --- | --- | --- |
| Which item | Path, `/items/3` | It identifies one resource |
| Filter, page, sort | Query, `?page=2` | It changes the view of a collection |
| A document to create | Body | The next lesson. A bare `name: str` is **not** a body |

A parameter with no default and no `Path`/`Query`/`Body`, sitting on a plain type such as `str` or `int`, is a **query** parameter when it is not in the path. People expect JSON and send a query by accident. Wrap a document in a Pydantic model.

## Say this

"The path names the resource. The query string filters or pages it. The type and the bounds are checked before my function runs, and a failure is 422 with `loc` pointing at the field."

## Mistake to avoid

Using the path for a filter (`/items/category/books`) when the client is choosing a view, not a single resource. And trusting `item_id` inside the function after you already typed it as `int`. The check already happened.
