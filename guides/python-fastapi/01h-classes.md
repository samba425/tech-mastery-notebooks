# Classes that hold up

You have already seen a class with `__init__`. This page is the rest of what you need before Pydantic and SQLModel feel like new languages. They are not. They write `__init__` for you and add checks.

## Methods, and what `self` is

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

    def raise_price(self, amount: float) -> None:
        self.price += amount

chai = MenuItem(1, "Masala Chai", 30)
chai.raise_price(5)
print(chai.label())   # Masala Chai — 35
```

`self` is the object you called the method on. `chai.raise_price(5)` is `MenuItem.raise_price(chai, 5)`. If you forget `self` in the definition, the call crashes with `TypeError`.

A function that does not use `self` does not belong on the class. Leave it as a normal function in the module.

## Inheritance is a last resort

```python
class Drink(MenuItem):
    def __init__(self, id: int, name: str, price: float, size_ml: int):
        super().__init__(id, name, price)
        self.size_ml = size_ml

cutting = Drink(4, "Cutting Chai", 15, 100)
print(cutting.label())
```

`super().__init__` runs the parent constructor, so the price check still happens. Skip it and `Drink` has no `name`.

Prefer a field over a subclass when the only difference is data. `size_ml` on `MenuItem` is simpler than a `Drink` class, until a drink has behavior a snack does not. The apps in this course almost never subclass. They use three models for one table: the row, the create body, and the read body. Those are siblings, not a parent and a child. Different classes because the client may set different fields.

## The methods you will actually see

```python
class MenuItem:
    def __init__(self, id: int, name: str, price: float):
        self.id = id
        self.name = name
        self.price = price

    def __str__(self) -> str:
        return f"{self.name} ({self.price:.0f})"

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, MenuItem):
            return False
        return self.id == other.id

print(MenuItem(1, "Masala Chai", 30))
print(MenuItem(1, "Masala Chai", 30) == MenuItem(1, "other name", 99))  # True
```

`__str__` is what `print` uses. Without it you see `<MenuItem object at 0x...>`, which tells you nothing. `__eq__` decides `==`. Default equality is “the same object in memory,” not “the same id.” Two rows loaded twice are different objects with the same id. Define `__eq__` when that should count as the same item.

You do not need `__repr__`, `__hash__`, or `__len__` to be comfortable. Know they exist so a traceback that names them is not a mystery. `__repr__` is the unambiguous text for debugging. `__hash__` is what lets an object be a dict key. If you define `__eq__` and want to put the object in a set, you must define `__hash__` too, or Python will refuse.

## A dataclass is a class without the boilerplate

```python
from dataclasses import dataclass

@dataclass
class Point:
    lat: float
    lng: float

here = Point(18.52, 73.85)
print(here)   # Point(lat=18.52, lng=73.85)
```

`@dataclass` writes `__init__`, `__eq__`, and `__repr__`. It does not validate. Pydantic’s `BaseModel` is a dataclass that also checks types and powers FastAPI. SQLModel is that, plus a table. When you read `class OrderIn(BaseModel)`, you are reading a class. The framework filled in the methods.

```flow
__init__ | Builds one object and rejects a bad price
self | The object the method was called on
super | Run the parent constructor first
__str__ | What print shows
__eq__ | What == compares
BaseModel | A class whose __init__ also validates
```

```layers
Fields | Data on the object
Methods | Behavior that uses that data
Parent class | Shared checks, via super()
Sibling models | Create, row, and read. Not inheritance.
dataclass | The boring methods, written for you
Pydantic | Those methods, plus the checks FastAPI runs
```

## Do this once

Write `MenuItem` with `__init__`, `label`, and `__str__`. Create two items with the same id and different names. Print them. Then decide, in one sentence, whether `==` should compare id or name, and implement that.
