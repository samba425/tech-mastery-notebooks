# Routes: Chai menu and pincode lookup

These two apps are the whole of “how does data get into a function, and how does an error get out.” Chai menu never writes anything. Pincode lookup adds a JSON body and your own exception types. Read this with the folders open: `fastapi/fastapi/01-chaimenu` and `fastapi/fastapi/02-pincode-lookup`.

## Chai menu — the files

| File | What it owns |
| --- | --- |
| `main.py` | The app, three routes, the 404s |
| `models.py` | `MenuItem` and `MenuResponse` |
| `data.py` | The list of nine items. It is not a database. Restart and it is the same list. |

Run it from that folder:

```bash
uvicorn main:app --reload --port 8000
```

Open `http://127.0.0.1:8000/docs`. You should see `GET /`, `GET /menu`, and `GET /menu/{item_id}`.

## The three calls

**Every item**

```bash
curl http://127.0.0.1:8000/menu
```

```json
{
  "status": "success",
  "count": 9,
  "items": [
    {
      "id": 1,
      "name": "Masala Chai",
      "category": "chai",
      "price": 30.0,
      "description": "Classic Indian spiced tea with ginger and cardamom",
      "available": true
    }
  ]
}
```

You did not set `status`. `MenuResponse` has `status: str = "success"`, so Pydantic fills it when you construct `MenuResponse(count=..., items=...)`.

**One category**

```bash
curl "http://127.0.0.1:8000/menu?category=chai"
```

`category` is a query parameter because it is not inside `{}` in the path. The function lowercases it and keeps dicts whose `category` matches.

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

**One item**

```bash
curl http://127.0.0.1:8000/menu/1
curl http://127.0.0.1:8000/menu/99
curl http://127.0.0.1:8000/menu/abc
```

| Call | What happens | Status |
| --- | --- | --- |
| `/menu/1` | The loop finds id 1 and returns that dict | 200 |
| `/menu/99` | The loop finishes, `HTTPException` fires | 404 |
| `/menu/abc` | `item_id: int` cannot parse `abc`. Your function never runs | 422 |

```flow
GET /menu/1 | Path contains the id
Parse int | abc stops here with 422
Scan the list | Compare item["id"]
Found | Return the dict. MenuItem checks the fields.
Missing | raise HTTPException 404
```

```layers
URL | Path identifies one item. Query filters the list.
Type | int in the path is checked before your code
List scan | Fine for nine items. A dict keyed by id is the next step.
MenuResponse | Forces count, items, and a default status
404 | The shape was valid and the thing is not there
```

## A real mismatch in this app

`data.py` uses the categories `chai`, `snacks`, and `combos`. The query description says “chai, snack or combo”. So this fails:

```bash
curl "http://127.0.0.1:8000/menu?category=snack"
```

You get 404, “No item found in category: snack”, even though samosas exist under `snacks`. The filter is exact. A description string is not a validator. If you want both spellings to work, normalize them in the function. Do not “fix” it by changing only the sentence in `Query(...)`.

## What `response_model` changes

Return a plain dict and FastAPI will still send JSON. `response_model=MenuItem` on `GET /menu/{item_id}` does three extra things:

1. Documents the shape in `/docs`.
2. Drops keys that are not fields on `MenuItem`.
3. Rejects the response if a required field is missing or the wrong type. That becomes a 500, because the bug is yours, not the client’s.

So a response model is a contract you can break, and the break is visible. It is not decoration.

## Pincode lookup — two routes, two outcomes

| Call | Body | Success |
| --- | --- | --- |
| `GET /pincode/560001` | none | One `LocationResponse` |
| `POST /pincode/bulk` | `{"pincodes": ["560001", "999999"]}` | `found`, `not_found`, `results`, `missing` |

`BulkRequest` will not accept an empty list or more than 20 codes, and each code must be six digits. That check is a Pydantic `field_validator`, so a bad body is **422** before `bulk_lookup` runs.

```python
class BulkRequest(BaseModel):
    pincodes: list[str]

    @field_validator("pincodes")
    @classmethod
    def validate_pincodes(cls, values):
        if len(values) == 0:
            raise ValueError("At least one pincode is required")
        if len(values) > 20:
            raise ValueError("Maximum 20 pincodes allowed per request")
        for code in values:
            if len(code) != 6 or not code.isdigit():
                raise ValueError("Each Pincode must be exactly 6 digit")
        return values
```

The single-code route does **not** use that model. It checks by hand and raises `InvalidPinCodeError`. Same rule, two mechanisms. The validator is the one you want for a body. The hand check exists so you can see a custom exception.

```bash
curl http://127.0.0.1:8000/pincode/560001
curl http://127.0.0.1:8000/pincode/12
curl -X POST http://127.0.0.1:8000/pincode/bulk \
  -H 'content-type: application/json' \
  -d '{"pincodes": ["560001", "000000"]}'
```

A code that is not in the dict is not a failed bulk request. `bulk_lookup` appends it to `missing` and still returns 200. One bad row in a batch should not throw away the rows that worked. That is a product choice. Say it that way.

## The bug you should be able to demo

`invalid_pincode_handler` returns **400**. It is never registered.

```python
app.add_exception_handler(PinCodeNotFoundError, pincode_not_found_handler)
app.add_exception_handler(InvalidPinCodeError, pincode_not_found_handler)
```

`GET /pincode/12` raises `InvalidPinCodeError` and the client still gets 404 with “No location for pincode”. The fix is to register `InvalidPinCodeError` with `invalid_pincode_handler`.

There is a second, quieter issue. `GET /pincode/{code}` is declared before `POST /pincode/bulk`. They do not collide, because one is GET and one is POST. If both were GET, the path parameter would capture the word `bulk` and you would look up a pincode named bulk. Fixed paths go above parameter paths when the method is the same.

```flow
POST /pincode/bulk | JSON body
BulkRequest | 422 if the list is empty, too long, or a code is not 6 digits
Loop | Split into results and missing
BulkResponse | found, not_found, results, missing
200 | Partial success stays a success
```

## Practice

1. `GET /menu?category=combos` and count the items yourself against `data.py`.
2. `GET /menu?category=snack` and explain the 404 in one sentence.
3. `GET /pincode/12` and name the handler that actually ran.
4. POST a bulk body with 21 codes and read the 422. Then POST two codes, one missing, and show that the status is still 200.
