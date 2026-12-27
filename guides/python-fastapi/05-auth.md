# Auth: Kitab Exchange

Kitab Exchange is a used-book board. Anyone can look. Writing requires a key.

```python
API_KEY = "my_secret_api_key"

def verify_api_key(x_api_key: str = Header()):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API Key")
    return x_api_key
```

`Header()` tells FastAPI to read the HTTP header `x-api-key`. Underscores in the parameter name map to hyphens in the header. If the header is absent, FastAPI answers 422 before your `if` runs. If the header is present and wrong, you raise 401.

## Put the lock on the write, not on the router

Listing books is public. Creating and editing require the dependency:

```python
@router.get("/", response_model=list[BookRead])
def list_books(..., session: Session = Depends(get_session)):
    ...

@router.post("/", response_model=BookRead)
def create_book(
    book_data: BookCreate,
    session: Session = Depends(get_session),
    api_key: str = Depends(verify_api_key),
):
    book = Book.model_validate(book_data)
    ...
```

`model_validate` builds a `Book` from the create model. It is the same idea as `Review(**review.model_dump())` in Rangmanch. Two styles, one meaning: copy the client’s fields into the table class.

The list query also hides sold books (`Book.is_sold == False`) and applies `title` and `author` only when those query params arrive. Same pattern as Dabbawala’s status filter.

```flow
POST /books | Client sends JSON and a header
Header x-api-key | Missing header is 422
verify_api_key | Wrong key is 401 and the route does not run
BookCreate | Bad JSON is 422
get_session | A database session
model_validate | Request fields become a Book row
commit | The row is stored
BookRead | The client sees the stored book, not the table class
```

## What is wrong with this key, and what you say instead

The key is a string in `auth.py`. Anyone with the repository has it. A restart is not required to leak it; the leak is the commit.

The sentence you want: “The check belongs in a dependency. The secret belongs in the environment, read at startup. This sample hardcodes it so the lesson can run, and that would be a review comment on a real service.”

401 means “I don’t accept this credential.” 403 means “I know who you are, and you still may not do this.” This app only has the first case. Don’t call the 401 a permission error.

## Two models, on purpose

`BookCreate` is what the client is allowed to send. `BookRead` is what the client is allowed to see. `Book` is the table. If those three are the same class, a client can set `id` or `is_sold` by putting them in the JSON. Separate classes are the boundary.
