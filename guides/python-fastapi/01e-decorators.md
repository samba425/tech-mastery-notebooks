# Functions, decorators, and modules

`@app.get("/")` is not syntax FastAPI invented. It is a decorator. If you can write a small one, the framework stops looking like magic.

## Extra arguments

```python
def line(name, price, *extras, currency="INR", **meta):
    print(name, price, extras, currency, meta)

line("chai", 40, "hot", "sweet", table=3)
# chai 40 ('hot', 'sweet') INR {'table': 3}
```

`*extras` collects extra positional arguments into a tuple. `**meta` collects extra keyword arguments into a dict. A default such as `currency="INR"` is optional. FastAPI uses the same idea: a parameter with a default can be omitted, a parameter without one is required.

## A decorator wraps a function

```python
def logged(func):
    def wrapper(*args, **kwargs):
        print("calling", func.__name__)
        result = func(*args, **kwargs)
        print("result", result)
        return result
    return wrapper

@logged
def read_root():
    return {"status": "healthy"}

read_root()
```

`@logged` means `read_root = logged(read_root)`. The name `read_root` now points at `wrapper`. Calling it runs your print, then the original function.

`@app.get("/")` does that at import time. The wrapper FastAPI returns is what Uvicorn calls on a request. Your function still runs. The wrapper parsed the HTTP and will encode the return value.

```layers
def read_root | The function you wrote
@app.get | Calls a decorator with that function
Decorator | Registers the path and returns a wrapper
Import time | This happens when Python loads the file, before any request
Request | Uvicorn calls the wrapper, which calls you
```

```flow
Python loads main.py | The file runs top to bottom
@app.get("/") | Registers GET / and wraps read_root
No request yet | The route already exists
A GET arrives | The wrapper parses HTTP
read_root runs | Returns a dict
Wrapper | Encodes JSON and sets the status
```

Use `functools.wraps` when you want the wrapper to keep the original function’s name. FastAPI does this so `/docs` can show your function name.

## A module is a file

```python
# models.py
class MenuItem:
    pass

# main.py
from models import MenuItem
```

`from models import MenuItem` runs `models.py` once and binds the class. Importing `main` from `models` while `main` imports `models` is a circular import. Keep `data.py` and `models.py` free of the app object. That is why the chai app is three files.

```python
def main():
    print("run the server")

if __name__ == "__main__":
    main()
```

`__name__` is `"__main__"` only when you run the file directly. When another file imports it, `__name__` is the module name and the server does not start. The foundation app uses this around `uvicorn.run`.

## Do this once

Write `logged` exactly as above, decorate a function that adds two numbers, and call it. Then say out loud what `@app.get("/")` does, without using the word “magic.”
