# Database and routers: Rangmanch and Dabbawala

Chai menu forgets nothing because it never remembers anything. Rangmanch writes a review and can read it after a restart. Dabbawala adds a status, paging, and a daily count. Both stop putting routes in `main.py`.

Folders: `fastapi/fastapi/03-rangmanch-review` and `fastapi/fastapi/04-dabbe-wala`.

## What changed from the first apps

| Piece | Where | Why |
| --- | --- | --- |
| `lifespan` | `main.py` | Create tables once, when the process starts |
| `APIRouter` | `routes/reviews.py`, `routes/orders.py` | A file of related routes, mounted with `include_router` |
| `SQLModel` | `models.py` | One class can be a table, another only a request |
| `get_session` | `database.py` | Opens a session for this request and closes it after |

Rangmanch’s database file is the pattern to memorize:

```python
DATABASE_URL = "sqlite:///rangmanch.db"
engine = create_engine(DATABASE_URL, echo=True)

def create_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session
```

`echo=True` prints the SQL. Leave it on while you are learning. `yield` is why the session closes even when the route raises: the `with` block exits after the route returns. A dependency that only `return`s a session cannot do that cleanup.

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    yield
```

Code before `yield` is startup. No user is waiting. Creating tables inside `POST /review` would do that work on the first request, and you would be tempted to call it again.

Kitab does the same job with `@app.on_event("startup")`. Prefer `lifespan` in new code. Know both, because this repo uses both.

## Three classes, one review

```python
class Review(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    play_name: str = Field(index=True)
    reviewer_name: str
    rating: int = Field(ge=1, le=5)
    comment: str
    created_at: datetime = Field(default_factory=datetime.now)

class ReviewCreate(SQLModel):
    play_name: str
    reviewer_name: str
    rating: int = Field(ge=1, le=5)
    comment: str

class ReviewRead(SQLModel):
    id: int
    play_name: str
    reviewer_name: str
    rating: int
    comment: str
    created_at: datetime
```

`table=True` is the only one SQLite stores. `ReviewCreate` has no `id` and no `created_at`, so the client cannot invent them. `ReviewRead` is what goes back, including the id the database assigned. `ReviewUpate` (the file spells it that way) makes `rating` and `comment` optional, for PATCH.

`Field(ge=1, le=5)` rejects a rating of 0 or 6 with **422** before the function runs.

## Create, list, average, get, patch, delete

Prefix is `/review`.

```bash
curl -X POST http://127.0.0.1:8000/review/ \
  -H 'content-type: application/json' \
  -d '{"play_name":"Hayavadana","reviewer_name":"Asha","rating":5,"comment":"Strong second half"}'
```

```python
def create_review(review: ReviewCreate, session: Session = Depends(get_session)):
    db_review = Review(**review.model_dump())
    session.add(db_review)
    session.commit()
    session.refresh(db_review)
    return db_review
```

`model_dump()` is the client’s fields. `Review(**that)` builds the row. `created_at` fills itself from `default_factory`. `commit` writes. `refresh` reloads the new id. Forget `commit` and the client can still see a Python object while the file `rangmanch.db` does not contain the row.

```bash
curl "http://127.0.0.1:8000/review/?play_name=Hayavadana&skip=0&limit=10"
curl http://127.0.0.1:8000/review/average/Hayavadana
curl http://127.0.0.1:8000/review/1
curl -X PATCH http://127.0.0.1:8000/review/1 \
  -H 'content-type: application/json' \
  -d '{"rating":4}'
curl -X DELETE http://127.0.0.1:8000/review/1
```

PATCH uses `exclude_unset=True`. If the client sends only `rating`, `comment` is left alone. Without that flag, a missing comment would be written as `None` and wipe the old text.

```python
update_data = update.model_dump(exclude_unset=True)
for key, value in update_data.items():
    setattr(review, key, value)
```

The average route is the first aggregation:

```python
select(func.avg(Review.rating), func.count(Review.id)).where(Review.play_name == play_name)
```

Zero reviews is 404. A play that exists returns `average_rating` rounded to two places and `total_reviews`. That math belongs in SQL, not in a Python loop over every row.

```layers
Process start | lifespan calls create_tables
POST /review | Body must match ReviewCreate or it is 422
Depends | Opens a session for this request only
add, commit, refresh | Write the row and read the new id back
ReviewRead | The client sees id and created_at
with Session | Closes even when the route raises
```

```flow
Client sends JSON | play name, reviewer, rating, comment
Field ge and le | rating 9 never reaches SQLite
Review row | id is still None
commit | SQLite assigns the id
refresh | The object now has that id
200 | ReviewRead, not the table class, is the contract
```

## Dabbawala — status, pages, and a count

An order is created as `preparing`. The client does not send a status. `OrderCreate` has name, address, and items only. `OrderStatus` is an enum: `preparing`, `picked_up`, `in_transit`, `delivered`. A query of `?status=shipped` is 422, because `shipped` is not a member. That is the point of an enum on a query parameter.

```bash
curl "http://127.0.0.1:8000/orders/?status=preparing&skip=0&limit=20"
curl "http://127.0.0.1:8000/stats/daily?summary_date=2026-04-07"
```

`limit` is `Query(20, ge=1, le=100)`. `limit=500` is 422. The query adds `WHERE` only for filters that were sent, then `offset` and `limit`. Filtering in Python after `select(Order)` loads the whole table. Don’t.

`/stats/daily` counts each status for one date. It types `summary_date: date`, then `datetime.combine` with that date. That works.

The list route types `created_date: str` and then calls `datetime.combine(created_date, ...)`. `combine` requires a `date`, not a string. A request that passes `created_date` raises `TypeError` and the client gets **500**. The stats route is the version that is right. The fix on the list route is to declare `created_date: date | None`.

## The health check that is not a route

```python
app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
```

The `@` is missing. `app.get(...)` returns a decorator and nobody applies it. `GET /health` is 404. The function sitting under the app does not register it. The decorator call does.

```flow
GET /orders?status=preparing&limit=20 | Query string
Enum and bounds | shipped or limit=500 is 422
select(Order) | Start from the table
where status | Only if the param was sent
offset and limit | This page only
SQLModel rows | Serialized as JSON
```

## Practice

1. Create two reviews for the same play with ratings 5 and 3. Fetch the average and check it is 4.
2. PATCH only the comment. Read the review and confirm the rating did not change.
3. Call `GET /orders/?limit=500` and `GET /orders/?status=shipped`. Both should be 422, for different reasons.
4. Call `GET /health` and explain the 404 from the missing `@`.
5. Delete `rangmanch.db`, start the app again, and confirm `lifespan` recreates the empty table.
