# Tests and running it

`TestClient` calls the app in-process. No port, no browser, same status codes a real client would see. If a route is hard to test, the route is doing too much.

## 1. One assertion on the status, one on the body

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

Run it with `pytest`. The client sends a real HTTP request through the stack, so path conversion, dependencies, and response models all run.

## 2. Test the failures, not only the happy path

```python
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()
ITEMS = {1: {"id": 1, "name": "Pen"}}

@app.get("/items/{item_id}")
def read_item(item_id: int):
    item = ITEMS.get(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

client = TestClient(app)

def test_found():
    assert client.get("/items/1").json()["name"] == "Pen"

def test_missing():
    response = client.get("/items/99")
    assert response.status_code == 404

def test_bad_type():
    response = client.get("/items/abc")
    assert response.status_code == 422
```

Three tests, three promises: a real id returns the row, an unknown id is 404, and a non-integer id is 422 because the function never ran. Skipping the 422 test is how a refactor from `int` to `str` ships unnoticed.

A body goes in `json=`:

```python
response = client.post("/items", json={"name": "Pen", "price": 20})
assert response.status_code == 201
```

A header goes in `headers=`:

```python
client.get("/me", headers={"Authorization": "Bearer " + token})
```

## 3. Swap the dependency, not the environment

```python
class FakeSettings:
    database_url = "sqlite://"

def test_with_fake_settings():
    app.dependency_overrides[get_settings] = lambda: FakeSettings()
    try:
        response = client.get("/health")
        assert response.status_code == 200
    finally:
        app.dependency_overrides.clear()
```

The `finally` matters. An override left in place leaks into the next test, which then passes for the wrong reason.

Point the database URL at a temporary SQLite file in the test settings, and create tables in a fixture. Do not run tests against the database you develop on.

## 4. Run it

On your machine, from the directory that contains `main.py`:

```bash
uvicorn main:app --reload --port 8000
```

Production is a process manager running Uvicorn without `--reload`, usually with more than one worker:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 2
```

Workers are separate processes. A dict you use as a cache is not shared between them, and it disappears on restart. Anything that must survive a restart goes in the database or in Redis.

`--host 0.0.0.0` listens on every interface so another machine can connect. `--host 127.0.0.1` listens only on your own machine. Use the second one until you mean to expose the port.

The environment is set outside the process, not inside the code:

```bash
export DATABASE_URL=sqlite:///items.db
export SECRET_KEY=replace-me
uvicorn main:app --reload
```

## Say this

"TestClient drives the real app in-process. I assert the status and the body for the success, the 404, and the 422. Dependencies are replaced through dependency_overrides and cleared afterwards. Production runs Uvicorn without reload, and in-memory state is not shared across workers."

## Mistake to avoid

Testing by printing in the route and looking at the terminal. The status code is the assertion. A print still passes when you return 200 for a missing row.
