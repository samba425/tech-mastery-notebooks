# Request bodies and response models

A Pydantic model is the shape of a JSON document. FastAPI reads the body, builds the model, and throws **422** if a field is missing or the wrong type. Your function receives the object, not a dict you have to check by hand.

## 1. A body is a model parameter

```python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class Item(BaseModel):
    name: str
    price: float
    in_stock: bool = True

@app.post("/items/")
def create_item(item: Item):
    return {"item": item}
```

```bash
curl -X POST http://127.0.0.1:8000/items/ \
  -H 'content-type: application/json' \
  -d '{"name": "Pen", "price": 20}'
```

```json
{"item": {"name": "Pen", "price": 20.0, "in_stock": true}}
```

`in_stock` was omitted, so the default `True` filled it. `"price": "free"` never reaches `create_item`. It is 422, and `loc` is `["body", "price"]`.

FastAPI treats a `BaseModel` parameter as the body. That is the rule that separates this lesson from the query-parameter lesson.

## 2. Put the rules on the fields

```python
from pydantic import BaseModel, Field

class Item(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    price: float = Field(gt=0)
    in_stock: bool = True
```

`Item(name="", price=-1)` raises `ValidationError` before any database call. In a route that same failure is the 422 response. `gt=0` rejects zero. `ge=0` would allow it. Pick the one the business rule actually is.

## 3. A nested document is a nested model

```python
class Address(BaseModel):
    city: str
    pin: str = Field(pattern=r"^\d{6}$")

class Order(BaseModel):
    item: str
    qty: int = Field(ge=1, le=20)
    address: Address
```

A bad pin is 422 at `["body", "address", "pin"]`. You do not walk the dict and check the pin yourself.

A rule that looks at two fields belongs in a model validator:

```python
from pydantic import BaseModel, model_validator

class Trip(BaseModel):
    start: str
    end: str

    @model_validator(mode="after")
    def end_after_start(self):
        if self.end < self.start:
            raise ValueError("end is before start")
        return self
```

This still becomes 422, because the JSON did not satisfy the model. Use **400** only when the JSON is valid and a rule outside the schema rejects it (the next lesson).

## 4. The response model is a contract, not a copy of the input

```python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class UserIn(BaseModel):
    name: str
    password: str

class UserOut(BaseModel):
    id: int
    name: str

@app.post("/users", response_model=UserOut, status_code=201)
def create_user(user: UserIn):
    # password is hashed and stored here. It is not part of UserOut.
    return {"id": 1, "name": user.name, "password": user.password}
```

The client receives `{"id": 1, "name": "Siva"}`. `password` is dropped because it is not on `UserOut`. A missing `id` is an error at response time, which surfaces as **500**: you broke your own contract.

`status_code=201` means "created". The default 200 is the wrong promise for a create.

This is why one table usually has three classes:

| Class | Who uses it | Has |
| --- | --- | --- |
| `UserIn` | The request body | `name`, `password`. No `id`. The client must not choose the id |
| `User` | The database row | `id`, `name`, `password_hash` |
| `UserOut` | The response | `id`, `name`. No password |

One class for all three lets a client set `id` or read the password hash.

## 5. Extra fields

By default a model ignores fields it does not declare. `UserIn(name="Siva", password="x", admin=True)` drops `admin`. The route never sees it. If you need to reject unknown fields, set `model_config = ConfigDict(extra="forbid")` on the model. Then `admin` is 422.

## Say this

"A BaseModel parameter is the JSON body. Field rules and validators run before my function. `response_model` is the contract I send back: extra fields such as a password are stripped, and `status_code=201` marks a create."

## Mistake to avoid

Returning the input model from a create route. The input has the password and no id. Return the output model, or a dict that matches it.
