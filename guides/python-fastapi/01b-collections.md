# Lists, dicts, tuples, sets

The chai menu is a list of dicts. The pincode table is a dict. Pick the one that matches the question you ask.

## List — ordered, you scan it

```python
menu = [
    {"id": 1, "name": "Masala Chai", "category": "chai", "price": 40},
    {"id": 2, "name": "Samosa", "category": "snack", "price": 25},
    {"id": 3, "name": "Cutting Chai", "category": "chai", "price": 20},
]

first = menu[0]
last = menu[-1]
chai = [item for item in menu if item["category"] == "chai"]
print(len(chai))   # 2
```

`menu[0]` is position. `item["id"]` is a name. Mixing them up is the usual bug.

The same filter is the body of `GET /menu?category=chai`.

## Dict — one key, one lookup

```python
pincodes = {
    "560001": {"city": "Bengaluru", "state": "Karnataka"},
    "411001": {"city": "Pune", "state": "Maharashtra"},
}

print("560001" in pincodes)          # True
print(pincodes["560001"]["city"])    # Bengaluru
print(pincodes.get("000000"))        # None, no KeyError
```

`code in pincode_db` in the lookup app is this test. A missing key is not an exception until you use `pincodes[code]` directly.

## Tuple — a fixed pair you can unpack

```python
item = ("Masala Chai", 40)
name, price = item
print(f"{name} {price}")
```

A tuple cannot grow. Use it when the shape is fixed: a point, a pair, a function returning two things.

## Set — membership, no duplicates

```python
categories = {"chai", "snack", "chai"}
print(categories)             # {'chai', 'snack'}
print("chai" in categories)   # True
```

Use a set when the only question is “have I seen this?”. It does not keep order and it does not keep two copies.

## Loop with the index when you need it

```python
for index, item in enumerate(menu, start=1):
    print(index, item["name"])
```

## Build a dict from a list

```python
by_id = {item["id"]: item for item in menu}
print(by_id[2]["name"])   # Samosa
```

This is how you turn the chai list into an O(1) lookup once you are tired of scanning. The interview line: “A list is for a filter. A dict is for a key. I convert when the access pattern changes.”

```layers
List | Ordered items, scan or filter
Dict | Exact key to a value
Tuple | Fixed pair, unpack it
Set | Membership, duplicates disappear
Comprehension | Build a new list or dict in one expression
```

```flow
Start with the question | Filter, or lookup by key?
List | Keep order and scan
Dict | Jump by key
Comprehension | Build the filtered copy
get | Missing key returns None instead of crashing
```

## Do this once

From the `menu` above, print the names cheaper than 30. Then build `by_id` and print the name for id `1` without a loop.
