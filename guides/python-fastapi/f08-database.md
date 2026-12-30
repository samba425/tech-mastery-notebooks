# A database session per request

The pattern is small. One engine for the process. One session for the request. The route asks for the session with `Depends`, and the dependency closes it afterwards.

This lesson uses [SQLModel](https://sqlmodel.tiangolo.com/), which sits on SQLAlchemy and Pydantic. The same shape works if you write SQLAlchemy sessions by hand. Install it with `pip install sqlmodel`.

## 1. Three classes, one table

```python
from sqlmodel import Field, SQLModel

class Item(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str
    price: float
    sold: bool = False

class ItemIn(SQLModel):
    name: str
    price: float

class ItemOut(SQLModel):
    id: int
    name: str
    price: float
    sold: bool
```

`table=True` makes `Item` a table. `ItemIn` and `ItemOut` are ordinary models. `ItemIn` has no `id` and no `sold`, so a client cannot set either of them on create. New rows start with `sold=False` because the table default says so.

## 2. The engine lives for the process, the session lives for the request

```python
from sqlmodel import Session, SQLModel, create_engine
from fastapi import Depends

engine = create_engine("sqlite:///items.db")

def create_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session
```

`create_all` belongs in the lifespan, so it runs once at startup. `get_session` opens a session, yields it to the route, and the `with` block closes it when the route returns or raises.

SQLite needs one extra argument when several threads talk to one file:

```python
engine = create_engine(
    "sqlite:///items.db",
    connect_args={"check_same_thread": False},
)
```

## 3. Create, list, read, patch, delete

```python
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select

router = APIRouter(prefix="/items", tags=["items"])

@router.post("", response_model=ItemOut, status_code=201)
def create_item(body: ItemIn, session: Session = Depends(get_session)):
    row = Item.model_validate(body)
    session.add(row)
    session.commit()
    session.refresh(row)
    return row

@router.get("", response_model=list[ItemOut])
def list_items(
    session: Session = Depends(get_session),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
):
    return session.exec(select(Item).offset(offset).limit(limit)).all()

@router.get("/{item_id}", response_model=ItemOut)
def read_item(item_id: int, session: Session = Depends(get_session)):
    row = session.get(Item, item_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return row
```

`model_validate(body)` copies the input into a table row. `commit` writes it. `refresh` reloads the id the database just assigned, so the response contains it. Without `refresh`, `row.id` can still be `None` and `ItemOut` fails.

`offset` and `limit` are query parameters with bounds. `?limit=500` is 422. That is paging. Do not return the whole table.

## 4. Patch changes only the fields the client sent

```python
class ItemUpdate(SQLModel):
    name: str | None = None
    price: float | None = None

@router.patch("/{item_id}", response_model=ItemOut)
def update_item(item_id: int, body: ItemUpdate, session: Session = Depends(get_session)):
    row = session.get(Item, item_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Item not found")
    changes = body.model_dump(exclude_unset=True)
    row.sqlmodel_update(changes)
    session.add(row)
    session.commit()
    session.refresh(row)
    return row
```

A body of `{"price": 30}` must not wipe `name`. `exclude_unset=True` keeps only the fields that were present in the JSON. A field set to `null` is included. A field left out is not. That is the difference between "set this to null" and "leave this alone".

```python
@router.delete("/{item_id}", status_code=204)
def delete_item(item_id: int, session: Session = Depends(get_session)):
    row = session.get(Item, item_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Item not found")
    session.delete(row)
    session.commit()
```

## Say this

"One engine per process, one session per request, closed by yield. ItemIn cannot set the id. A patch uses exclude_unset so omitted fields stay as they are. A missing row is 404 after the id has already parsed."

## Mistake to avoid

Calling `commit` and then returning `row` without `refresh` on a create. The response model wants the new id, and the database has not handed it back to the object yet.
