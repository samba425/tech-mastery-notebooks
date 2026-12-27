# Database and routers

Chai menu and pincode lookup forget everything when the process stops. Rangmanch and Dabbawala write rows. The route files also stop living in `main.py`.

## Startup is not a request

Rangmanch opens its tables once, when the process starts.

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    yield
    print("Shutting down the app")

app = FastAPI(lifespan=lifespan)
app.include_router(reviews_router)
```

Code before `yield` is startup. Code after `yield` is shutdown. No request is involved. Creating tables inside a route would run that work on the first user’s request, and again if you were careless.

`include_router` mounts a group of routes. The review routes live in `routes/reviews.py` with `prefix="/review"`. `main.py` stays a list of routers plus lifespan. That split is what you defend when someone asks how the file stays readable at twenty endpoints.

Kitab Exchange does the same job with the older hook:

```python
@app.on_event("startup")
def on_startup():
    create_tables()
```

Prefer `lifespan` in new code. `@app.on_event("startup")` still works. Know both, because this repo uses both.

## A session is a dependency

```python
def create_review(review: ReviewCreate, session: Session = Depends(get_session)):
    db_review = Review(**review.model_dump())
    session.add(db_review)
    session.commit()
    session.refresh(db_review)
    return db_review
```

`model_dump()` turns the request model into a dict of fields. `Review(**that)` builds the table row. `commit` writes it. `refresh` reloads database-filled columns such as the id and the timestamp, so the response contains them.

`get_session` yields a session and closes it after the route. Forgetting `commit` means the caller sees a success and the row is gone. Forgetting to close the session leaks connections. The dependency exists so the route cannot forget the close.

```flow
Process starts | lifespan calls create_tables
POST /review | Body becomes ReviewCreate
Depends(get_session) | Opens a SQLModel session
add and commit | The row is written
refresh | The new id comes back from the database
Response model | ReviewRead is what the client sees
Session closes | The dependency finishes after the return
```

## Filters and paging — Dabbawala

`GET /orders` does not return the whole table.

```python
status: OrderStatus | None = Query(default=None)
skip: int = Query(0, ge=0)
limit: int = Query(20, ge=1, le=100)
```

`ge` and `le` are bounds. `limit=500` is 422. The query then adds `WHERE` only for the filters that were sent, then `offset` and `limit`.

```flow
GET /orders?status=delivered&skip=20&limit=20 | Query string
Validate bounds | limit above 100 never reaches SQL
select(Order) | Start from the table
where status | Only if the query param was sent
offset and limit | Page through the rest
session.exec | The rows for this page
```

Say this: “Filtering happens in SQL. I do not load the table and filter in Python.”

## The route that is not a route

At the bottom of Dabbawala’s `main.py`:

```python
app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
```

The `@` is missing. `app.get(...)` returns a decorator and nobody applies it. `health_check` is an ordinary function. `GET /health` is 404.

The fix is `@app.get("/health", tags=["health"])`.

This is a good thing to notice in a review. The function looks registered because it sits under the app and mentions the path. Registration is the decorator call, not the position of the function in the file.
