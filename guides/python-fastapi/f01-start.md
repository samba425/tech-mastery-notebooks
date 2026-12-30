# FastAPI: the first app

FastAPI is a Python web framework for HTTP APIs. Three programs do the work, and interviews expect you to keep them separate.

| Piece | Job |
| --- | --- |
| **Uvicorn** | The process that listens on a port and hands each request to your app |
| **FastAPI** (built on **Starlette**) | Matches the path and the method to one function, and runs dependencies around it |
| **Pydantic** | Checks the input and the output against the types you declared |

You write a function that returns a dict. You do not build the HTTP response string yourself.

## Install and run

```bash
pip install fastapi uvicorn
uvicorn main:app --reload
```

`main:app` means "the variable `app` inside the file `main.py`". `--reload` restarts the process when you save a file. Use it on your machine. Do not use it as the production process.

## 1. A route is a function

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def root():
    return {"message": "Hello, World!"}
```

`@app.get("/")` is an ordinary Python decorator. It runs when Python imports the file, and it registers `root` for `GET /`. A browser or `curl http://127.0.0.1:8000/` then calls that function.

The dict comes back as JSON:

```json
{"message": "Hello, World!"}
```

The status is **200** and the header is `Content-Type: application/json`. FastAPI chose both because you returned a dict and did not say otherwise.

```layers
Client | Sends GET /
Uvicorn | Accepts the connection and calls the app
FastAPI | Finds the function registered for GET /
Your function | Returns a dict
Pydantic | Checks the return value when you declared a response model
JSON | The dict is encoded and sent with status 200
```

```flow
Import main.py | The decorator registers the function before any request
Request arrives | Uvicorn calls FastAPI with the method and the path
Match | GET / is root
Run | root returns a dict
Encode | FastAPI writes JSON and 200
```

## 2. The docs are generated from the code

With the app running:

- Swagger UI is `http://127.0.0.1:8000/docs`
- ReDoc is `http://127.0.0.1:8000/redoc`
- The raw schema is `http://127.0.0.1:8000/openapi.json`

You do not write those pages. FastAPI builds the OpenAPI schema from the path, the types, and the models. If a parameter is missing from the docs, it is missing from the function signature.

## 3. What "async" means here

Starlette is an ASGI framework, so the app can `await` network calls without blocking the worker. A route that does no waiting is still a normal function:

```python
@app.get("/async-data")
async def get_data():
    return {"message": "This runs asynchronously"}
```

`async def` does not make this faster. There is no `await` inside it, so nothing overlaps. The async lesson shows when `async` actually helps.

## What you return

| You return | The client receives |
| --- | --- |
| `{"ok": True}` | A JSON object |
| `[1, 2]` | A JSON array |
| `"hello"` | A JSON string, `"hello"`, not an object |
| `None` | `null`, status 200 |

A later lesson sets `status_code=204` when there should be no body at all.

## Say this

"Uvicorn listens. FastAPI routes the request to a function using the path and the method. Pydantic validates what comes in and what goes out. I return a Python object, and the framework encodes the JSON."

## Mistake to avoid

Putting business logic in a comment and thinking the decorator does it. `@app.get("/")` only registers the function. The function body is the only code that runs for that request.
