# Auth: Kitab Exchange

Kitab Exchange is a used-book board. Anyone can look at users and unsold books. Creating a user, creating a book, editing a book, and marking it sold require a header. Folder: `fastapi/fastapi/05-kitab-exchange`.

## The files

| File | Owns |
| --- | --- |
| `main.py` | App, startup, `include_router` for users and books |
| `auth.py` | The one check: `x-api-key` |
| `database.py` | SQLite engine and `get_session` |
| `models/user.py`, `models/book.py` | Table, create, read, update classes |
| `routes/users.py` | Register and list |
| `routes/books.py` | List, create, patch, mark sold |

Startup still uses the older hook:

```python
@app.on_event("startup")
def on_startup():
    create_tables()
```

Same job as Rangmanch’s `lifespan`: tables exist before the first request.

## The lock

```python
API_KEY = "my_secret_api_key"

def verify_api_key(x_api_key: str = Header()):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API Key")
    return x_api_key
```

`Header()` with no default means the header is required. FastAPI turns the parameter name `x_api_key` into the header `x-api-key`.

| Request | Result |
| --- | --- |
| No `x-api-key` header | **422**. Your `if` never runs. FastAPI already rejected a missing required header. |
| Header present, wrong value | **401** from `verify_api_key`. The route body does not run. |
| Header matches | The dependency returns the key and the route runs. |

401 means “this credential is not accepted.” 403 means “I know who you are, and you still may not.” This app only has the first case. There are no users with different permissions. Everyone who knows the key is the same caller.

```bash
curl -X POST http://127.0.0.1:8000/users/ \
  -H 'content-type: application/json' \
  -H 'x-api-key: my_secret_api_key' \
  -d '{"name":"Asha","email":"asha@example.com"}'

curl http://127.0.0.1:8000/users/
```

List does not take `Depends(verify_api_key)`. Register does. That is why the second call works with no header.

Register also refuses a repeated email with **400** and “Email already registered.” That is a domain rule, not a validation error. The JSON shape was fine.

## Books

```bash
curl "http://127.0.0.1:8000/books/?title=Python"
curl -X POST http://127.0.0.1:8000/books/ \
  -H 'content-type: application/json' \
  -H 'x-api-key: my_secret_api_key' \
  -d '{"title":"Fluent Python","author":"Ramalho","price":2400,"user_id":1}'
curl -X PATCH http://127.0.0.1:8000/books/1 \
  -H 'content-type: application/json' \
  -H 'x-api-key: my_secret_api_key' \
  -d '{"price":1800}'
curl -X PATCH http://127.0.0.1:8000/books/1/sold \
  -H 'x-api-key: my_secret_api_key'
```

List hides sold books:

```python
query = select(Book).where(Book.is_sold == False)
if title:
    query = query.where(Book.title.contains(title))
if author:
    query = query.where(Book.author.contains(author))
```

`contains` is SQL `LIKE`, not “load every book and filter in Python.” A missing `title` query param means that `if` is skipped. Same pattern as Dabbawala’s optional status.

`POST` builds the row with `Book.model_validate(book_data)` instead of `Book(**book_data.model_dump())`. Same meaning: copy the client’s fields into the table class. `is_sold` stays the default `False` because `BookCreate` does not have that field. The client cannot mark a book sold by putting `"is_sold": true` in the create JSON. That field is not on the create model, so extra input is ignored.

PATCH uses `exclude_unset=True`, same as Rangmanch. Send only `price` and `is_sold` stays whatever it was. The dedicated route `PATCH /books/{id}/sold` sets `is_sold = True` and does not take a body. After that, `GET /books/` stops returning it.

```layers
POST /books | JSON plus a header
Missing header | 422, before your if
Wrong key | 401, route does not run
BookCreate | No id, no is_sold. Client cannot set them.
get_session | One SQLite session for this call
commit | The row is stored
GET /books | Public. Sold rows are filtered in SQL.
```

```flow
Header check | Depends(verify_api_key) runs first
Body check | BookCreate. Bad types are 422.
Session | Opened by get_session
model_validate | Request fields become a Book
commit and refresh | id comes back from SQLite
BookRead | id, title, author, price, is_sold, user_id
```

## The relationship, and what not to return

```python
class Book(SQLModel, table=True):
    user_id: int = Field(foreign_key="user.id")
    owner: Optional["User"] = Relationship(back_populates="books")
```

`user_id` is the column. `owner` is how you walk from a book to the user in Python. `BookRead` returns `user_id`, not the nested user. If you returned `owner` without thinking, you could also return the user’s other books, and those books’ owners, and the response would recurse. A read model is the list of fields you are willing to show.

`Book.model_rebuild()` at the bottom of `book.py` exists because `User` is imported after the class that names it. That line finishes the forward reference. You do not need it when both classes are in one file and ordered so the target exists first.

## What you say about the key

The key is a string in `auth.py`. Anyone with the repository has it. The check belongs in a dependency. The secret belongs in the environment, read at startup. This sample hardcodes it so the lesson runs, and that would be a review comment on a real service.

A shared key cannot tell Asha from Ravi. When people log in, you issue a token after checking a password, and the client sends `Authorization: Bearer <token>`. Use the shared key when one server you control calls your API. Use a token when a person logs in.

## Practice

1. `POST /users/` with no header. Confirm 422, not 401.
2. Send the wrong key. Confirm 401 and that no row appeared.
3. Register Asha, then register the same email again. Confirm 400.
4. Create a book, `PATCH .../sold`, then `GET /books/` and confirm it disappeared from the list.
5. `GET /users/` with no key and explain why that one is public.
