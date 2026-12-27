# One request, end to end

The foundation app is five lines of behavior. It is still the whole story. Every later app adds a box to this picture. It does not replace it.

```python
app = FastAPI()

@app.get("/")
def read_root():
    return {"message": "Welcome to swiggy Order service", "status": "healthy"}
```

`FastAPI()` builds the application object. `@app.get("/")` registers `read_root` for `GET /`. The decorator runs at import time, which is why the function exists as a route before any request arrives.

## Who listens

```python
uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
```

The string `"main:app"` means “the variable `app` inside the module `main`.” Uvicorn imports that object and serves it. `reload=True` restarts the process when a file changes. Use that on your machine. Do not use it as the production process model.

Run the same thing from the shell, which is what you will say you do:

```bash
uvicorn main:app --reload --port 8000
```

Open `http://127.0.0.1:8000/docs`. That page is generated from the decorators and the type hints. You did not write HTML for it.

Drag the stack. Each plate is one step of `GET /`. The highlighted plate is the step in the caption.

```layers
Browser | Sends GET / to 127.0.0.1:8000
Uvicorn | Accepts the connection and reads HTTP
Router | Finds read_root for GET /
read_root | Returns a Python dict
JSON | Encodes the dict and sets the content type
Browser | Shows status 200 and the message
```

```flow
Browser | GET http://127.0.0.1:8000/
Uvicorn | Accepts the TCP connection and speaks HTTP
FastAPI | Finds the function registered for GET /
read_root | Returns a dict
JSON encoder | Turns the dict into bytes
Browser | Reads status 200 and the message
```

## What you add next, and only next

| Need | Where it shows up |
| --- | --- |
| A second URL | Another decorator, or a router included from `main.py` |
| Input | A path parameter, a query parameter, or a Pydantic body |
| A guaranteed output shape | `response_model` |
| Work that must outlive the process | A database, opened during startup |
| A check before the route | `Depends` |
| Work that waits on other servers | `async def` and `await` |

If a design adds one of those before the route itself is boring and correct, the design is early. The foundation app is the boring correct route.
