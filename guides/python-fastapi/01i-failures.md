# Tracebacks, scope, and yield

You are proficient enough to keep going when you can read a crash, know which name is visible, and explain `yield`. Decorators and database sessions are those three ideas. They are not new syntax.

## Read a traceback from the bottom

```python
def price_of(menu, item_id):
    for item in menu:
        if item["id"] == item_id:
            return item["price"]
    raise KeyError(item_id)

print(price_of([{"id": 1, "price": 30}], 99))
```

Python prints the file and the line, innermost call last. The last line is the error type and the message. `KeyError: 99` means the lookup failed. The lines above it are who called whom. Start at the bottom, then walk up until you reach your file.

The exceptions you will meet:

| Error | You caused it by |
| --- | --- |
| `SyntaxError` | Code that cannot be parsed. A missing colon. The program does not start. |
| `NameError` | Using a name that was never assigned |
| `TypeError` | Calling a function with the wrong kind of argument, or adding a string to an int |
| `ValueError` | The type is right and the value is not. `int("abc")`, `date.fromisoformat("April")` |
| `KeyError` | `menu["missing"]` |
| `IndexError` | `menu[5]` when the list has two items |
| `AttributeError` | `item.price` when `item` has no `price`, often because it is `None` |
| `ZeroDivisionError` | Dividing by zero. An average of no reviews will do this if you forget the count check. |

`menu.get("missing")` returns `None` instead of `KeyError`. Use it when missing is normal. Use `[]` when missing is a bug you want to see.

Catch only the error you can respond to.

```python
try:
    qty = int(input("qty: "))
except ValueError:
    qty = 1
```

A bare `except:` hides `KeyboardInterrupt` and bugs. Do not write it. Inside a FastAPI route you usually do not catch at all. You `raise HTTPException` or a domain error and let a handler build the JSON.

## Scope: who can see the name

```python
tax = 0.05

def line_total(price, qty):
    total = price * qty * (1 + tax)
    return total

print(line_total(30, 2))
print(total)   # NameError. total lives inside the function.
```

A name assigned inside a function is local. A name read, and never assigned, is looked up outside. `tax` works because the function only reads it.

This fails, and it surprises people:

```python
count = 0

def bump():
    count = count + 1   # UnboundLocalError
```

The assignment makes `count` local for the whole function, including the read on the right. The fix is to return a new value, or to pass `count` in. Do not reach for `global`. A function that reassigns a global is hard to test.

A closure is a function that remembers a name from the function that built it.

```python
def multiplier(factor):
    def apply(value):
        return value * factor
    return apply

double = multiplier(2)
print(double(21))   # 42
```

`apply` still sees `factor` after `multiplier` has returned. A decorator is this. The wrapper remembers the original function.

## `yield` pauses and then resumes

```python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

for value in countdown(3):
    print(value)   # 3, then 2, then 1
```

`yield` produces one value and freezes the function. The next loop step resumes after the `yield`. The function does not start over. A generator is lazy. Nothing runs until you iterate.

FastAPI uses the same pause for a dependency:

```python
def get_session():
    session = {"open": True}
    try:
        yield session          # the route runs while we are paused here
    finally:
        session["open"] = False
```

Code before `yield` is setup. The route runs. Code after `yield` is cleanup, and `finally` runs it even when the route raises. That is the whole of `get_session` in Rangmanch. If the dependency `return`s instead of `yield`s, there is no cleanup step.

```flow
Crash | Read the last line of the traceback first
Error type | KeyError, ValueError, TypeError say what broke
Local name | Assigned inside the function, invisible outside
Closure | An inner function remembers the outer name
yield | Pause, let the caller run, then resume
finally | Cleanup runs even when the route raises
```

```layers
Traceback bottom | The exception and the message
Your frame | The line in your file, walking upward
try / except | Only for the error you can answer
Scope | Local if assigned, outer if only read
Decorator | A closure around the original function
yield dependency | Open, run the route, always close
```

## You can write Python for these apps when

You can slice and unpack without looking it up. You can dump and load JSON, including a date. You can write a class with `__init__`, `__str__`, and one method. You can read a traceback from the bottom and name the error. You can explain why a `yield` dependency closes the session when the route crashes.

NumPy, Pandas, and model training are still the other Python guide. They are not what is missing here.

## Do this once

Write `countdown` and print it. Then write `get_session` as above and call it with:

```python
generator = get_session()
session = next(generator)
print(session)
try:
    raise RuntimeError("route failed")
finally:
    next(generator, None)
print(session)
```

`open` should be `False` at the end. That is the cleanup you were missing.
