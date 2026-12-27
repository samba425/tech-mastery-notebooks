# Build, test, and run it

The apps taught the pieces. This page is how you know a route works, and how you run it without the habits that leak secrets.

## Pydantic is the gate

```python
from pydantic import BaseModel, Field

class OrderIn(BaseModel):
    item: str = Field(min_length=1, max_length=80)
    qty: int = Field(ge=1, le=20)

order = OrderIn(item="Masala Chai", qty=2)
print(order.model_dump())
```

`OrderIn(item="", qty=0)` raises `ValidationError` before any database call. In a route, FastAPI turns that into **422** and a JSON body that names the field. You do not write that JSON yourself.

`ge` and `le` are the same bounds Dabbawala puts on `skip` and `limit`.

## TestClient calls the app without a port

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

The decorator is on the function. Dabbawala’s health check omits `@`, so this test would get 404 and you would see the bug without a browser.

For a JSON body:

```python
response = client.post("/orders", json={"item": "Masala Chai", "qty": 2})
assert response.status_code == 200
```

For a bad body, assert **422**. For a missing row, assert **404**. For a bad API key, assert **401**. One test per status you promise.

Yatra already has `tests/test_stream_serialization.py` for the SSE helper. Copy that habit: test the pure function first, then the route.

## What runs where

```layers
pytest | Calls TestClient in this process
TestClient | Builds the HTTP call and reads the JSON
FastAPI | Routes, validates, runs the function
Your function | Returns a dict or raises
Assertion | status code and body, or the test fails
```

```flow
Write the route | One behavior, one URL
Write the test | The status code you promise
Run pytest | Green means the promise holds
Break it on purpose | Red means the test can see a bug
Fix the route | Green again
```

## Run it

From the app folder, with a virtual environment:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

`main:app` is the module and the variable. `--reload` is for your machine. In a deployed process you drop `--reload` and put a process manager in front of Uvicorn.

Read secrets from the environment.

```python
import os
api_key = os.environ["OPENAI_API_KEY"]
```

A missing variable then crashes at startup, which is what you want. A default of a real key in the source is how the RAG app is unsafe. `.env` stays out of git. If a key was ever in a file you shared, rotate it at the provider.

## Background work

A route should return when the client has what it needs. Work that the client does not wait for, such as a second analysis, can be a `BackgroundTasks` job or, as Vakeel does, a separate route the client calls later. A separate route is easier to retry and easier to test. Prefer it when the work can fail on its own.

## The map you now have

| You can… | Where you practiced it |
| --- | --- |
| Use types, collections, functions, classes, and errors | The three Python lessons |
| Follow one request through Uvicorn and a route | Foundation app |
| Choose path, query, body, and status codes | Chai menu, pincode |
| Open a database on startup and page a table | Rangmanch, Dabbawala |
| Lock a write behind a dependency | Kitab |
| Overlap network calls, or stream them | Yatra |
| Put a model behind a route without putting the key in the file | RAG, Netra, Vakeel |
| Prove a route with `TestClient` | This page |

NumPy, Pandas, and the machine-learning chapters stay in **Python Complete Guide** under Python Zero to Hero. They are the data-science track. They are not required to finish this API track.

```flow
venv and pip | The app's own packages
environ | The secret, not the file
uvicorn | The process that listens
pytest | The proof the route still works
/docs | The contract FastAPI generated
```
