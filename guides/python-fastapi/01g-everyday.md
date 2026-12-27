# Slicing, JSON, dates, and enums

The earlier lessons give you types and collections. This one is the Python you use every time you touch a real file, a request body, or a clock. Run each block.

## A slice is a window, not a copy of the idea

```python
code = "560001"
print(code[:2])     # 56     the first two characters
print(code[-2:])    # 01     the last two
print(code[::-1])   # 100065 reversed

menu = ["chai", "samosa", "cutting", "combo"]
print(menu[1:3])    # ['samosa', 'cutting']  start included, end excluded
print(menu[:2])     # ['chai', 'samosa']
```

`menu[1:3]` does not include index 3. That off-by-one is the usual bug. A slice of a list is a new list. Changing the slice does not change the original. Two names for the same list still share it. That was the previous lesson. A slice is the exception: it copies the window.

## Unpacking

```python
name, price = "Masala Chai", 30
first, *rest = [1, 2, 3, 4]
print(rest)   # [2, 3, 4]

point = (18.52, 73.85)
lat, lng = point
```

The number of names on the left must match, unless you use `*`. `a, b = [1]` raises `ValueError`. You will see that when a function returns one value and you expected two.

## JSON is text. A dict is Python.

```python
import json

order = {"item": "Masala Chai", "qty": 2, "hot": True}
text = json.dumps(order)
print(text)                  # {"item": "Masala Chai", "qty": 2, "hot": true}
back = json.loads(text)
print(back["qty"])           # 2
```

`True` becomes `true`. A tuple becomes a list. `datetime` and a Pydantic model do not survive `json.dumps` until you convert them. That is why Yatra’s stream helper walks the value and turns dates into strings before it dumps.

```python
from datetime import date
json.dumps({"day": date(2026, 4, 1)})          # TypeError
json.dumps({"day": date(2026, 4, 1).isoformat()})  # {"day": "2026-04-01"}
```

## Files

```python
from pathlib import Path
import json

folder = Path("data")
folder.mkdir(exist_ok=True)
path = folder / "order.json"
path.write_text(json.dumps({"item": "chai", "qty": 1}), encoding="utf-8")
loaded = json.loads(path.read_text(encoding="utf-8"))
print(loaded["item"])
```

`/` on a `Path` joins parts. `exist_ok=True` means “create it if it is missing, do not crash if it is already there.” Always pass `encoding="utf-8"`. The default depends on the machine.

## Dates

```python
from datetime import date, datetime, timedelta

start = date(2026, 4, 1)
end = date(2026, 4, 4)
print((end - start).days)          # 3

parsed = date.fromisoformat("2026-04-01")
print(parsed.isoformat())           # 2026-04-01

now = datetime.now()
later = now + timedelta(hours=1)
```

Subtracting two `date` values gives a `timedelta`, and `.days` is the integer Yatra uses to reject a trip. `fromisoformat` is what you want for `"2026-04-01"`. `"April 1"` raises `ValueError`. FastAPI does this conversion for you when the field is typed `date`. Knowing the error is how you read a 422.

`datetime.combine(some_date, datetime.min.time())` builds midnight on that day. It needs a `date`. Pass a string and you get `TypeError`. Dabbawala’s list route makes that mistake. The stats route types the parameter as `date` and works.

## An enum is a closed set of strings

```python
from enum import Enum

class OrderStatus(str, Enum):
    PREPARING = "preparing"
    PICKED_UP = "picked_up"
    DELIVERED = "delivered"

print(OrderStatus.PREPARING.value)   # preparing
print(OrderStatus("preparing"))       # OrderStatus.PREPARING
OrderStatus("shipped")                # ValueError
```

Dabbawala uses this. `?status=shipped` is 422 because `"shipped"` is not a member. A plain `str` would have accepted it and then failed later, or worse, stored it.

```flow
Slice | Take a window. The end index is not included.
Unpack | Names on the left, values on the right
json.dumps | Python dict becomes text
json.loads | Text becomes a dict
date | Calendar day. datetime is a day plus a clock.
Enum | Only the names you listed are legal
```

```layers
str and list | You already have these
Slice and unpack | Pull a piece out without a loop
json | The text on the wire and in a file
pathlib | Where that file lives
date | Trip length, created_at, a daily summary
Enum | Status values a client is allowed to send
```

## Do this once

Build a dict with `item`, `qty`, and a `date`. Write it to `data/order.json` using `isoformat`. Read it back. Print the item and the number of days from that date until `date(2026, 4, 10)`. Then try `OrderStatus("shipped")` and read the `ValueError`.
