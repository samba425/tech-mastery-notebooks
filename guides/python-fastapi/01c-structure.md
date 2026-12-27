# Functions, classes, errors, files

A FastAPI route is a function. A Pydantic model is a class. `raise` is how that function refuses to continue. This page is those three ideas with no framework.

## A function has inputs and one result

```python
def line_total(price: float, qty: int) -> float:
    if qty < 1:
        raise ValueError("qty must be at least 1")
    return price * qty

print(line_total(40, 2))   # 80.0
```

The annotations are hints. Python does not enforce them unless a tool such as Pydantic does. FastAPI is that tool at the edge of the request.

Default arguments:

```python
def greet(name: str = "guest") -> str:
    return f"hello {name}"
```

A mutable default is a trap. Never write `def add(item, box=[])`. The list is shared by every call. Use `box: list | None = None` and create a new list inside.

## A class groups data and the rules for it

```python
class MenuItem:
    def __init__(self, id: int, name: str, price: float):
        if price < 0:
            raise ValueError("price cannot be negative")
        self.id = id
        self.name = name
        self.price = price

    def label(self) -> str:
        return f"{self.name} — {self.price:.0f}"

chai = MenuItem(1, "Masala Chai", 40)
print(chai.label())
```

Pydantic’s `BaseModel` writes `__init__` for you from the annotations. You still need to know what a class is, because when validation fails you are looking at a class that refused to be constructed.

## Errors are objects you raise

```python
class PinCodeNotFoundError(Exception):
    def __init__(self, pincode: str):
        self.pincode = pincode
        super().__init__(pincode)

def lookup(code: str, table: dict) -> dict:
    if code not in table:
        raise PinCodeNotFoundError(code)
    return table[code]

try:
    lookup("000000", {})
except PinCodeNotFoundError as exc:
    print("missing", exc.pincode)
```

`try` only belongs where you can do something useful with the failure. Inside a FastAPI route you usually `raise` and let a handler build the JSON. Catching everything with a bare `except:` hides the bug.

## A file and a module

```python
from pathlib import Path

Path("notes.txt").write_text("masala chai\n", encoding="utf-8")
text = Path("notes.txt").read_text(encoding="utf-8")
```

`Path` closes the file for you. The older form is `with open("notes.txt") as handle:`, and the `with` block is the close.

A module is a file. `from models import MenuItem` means “load `models.py` and take the class `MenuItem`.” The chai app is three modules: `main.py`, `models.py`, `data.py`. Circular imports happen when `main` imports `models` and `models` imports `main`. Keep data and models free of the app object.

## A small test, so you trust the function

```python
def test_line_total():
    assert line_total(40, 2) == 80

def test_rejects_zero():
    try:
        line_total(40, 0)
    except ValueError:
        return
    raise AssertionError("expected ValueError")
```

Run `pytest`. FastAPI’s `TestClient` is this same idea aimed at a route: call the function through HTTP and assert the status code. That lesson is with the build notes, after the apps.

```layers
Function | Inputs, one return, a name you can test
Class | Fields plus the rules for building them
raise | Stop and hand an error object upward
except | Only where you can respond
Module | One file, imported by name
```

```flow
Define line_total | price and qty in, money out
Reject qty < 1 | raise ValueError
Call it | The caller gets 80.0 or an exception
Assert | pytest checks the number
Import | Another file uses the function by name
```

## Do this once

Put `line_total` in `billing.py`. Import it from `test_billing.py`. Run `pytest`. Then break the function on purpose and watch the test fail. That loop is how the rest of the course should feel.
