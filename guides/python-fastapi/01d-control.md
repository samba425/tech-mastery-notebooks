# Control flow, names, and mutability

A route is a function full of decisions. Most bugs in the apps are not FastAPI bugs. They are a name pointing at the wrong object, or a branch that never runs.

## Decisions and loops

```python
def menu_for(category, items):
    if category is None:
        return items
    found = []
    for item in items:
        if item["category"] == category:
            found.append(item)
    return found
```

`if` chooses a path. `for` walks a collection. `while` repeats until a condition changes. Prefer `for` when you know the collection. Use `while` when you stop on an event, such as “read until the client disconnects.”

`break` leaves the loop. `continue` skips to the next item. `return` leaves the function, which also leaves the loop.

```python
def find_item(item_id, items):
    for item in items:
        if item["id"] == item_id:
            return item
    return None
```

This is `GET /menu/{item_id}` without the framework. `None` means not found. The route turns that into 404.

## Two names, one object

```python
order = {"item": "chai", "qty": 1}
alias = order
alias["qty"] = 3
print(order["qty"])   # 3
```

`alias = order` does not copy the dict. Both names point at the same object. Assigning a new name to a number does copy the reference to an immutable value, so this does not surprise you:

```python
qty = 1
other = qty
other = 3
print(qty)   # 1
```

Lists, dicts, and your model objects are mutable. Integers, strings, and tuples are not. If a function mutates a list you passed in, the caller sees the change.

```python
def add_tax(order):
    order["total"] = order["price"] * 1.05
    return order
```

That writes into the caller’s dict. When you do not want that, copy first: `copy = dict(order)` for a shallow copy. Nested dicts are still shared. `copy.deepcopy` is the full copy, and you rarely need it in these apps.

## The default-argument trap

```python
def collect(item, box=[]):
    box.append(item)
    return box

print(collect("chai"))    # ['chai']
print(collect("samosa"))  # ['chai', 'samosa']
```

The list is created once, when the function is defined, and reused. Write this instead:

```python
def collect(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box
```

## Equality

`==` asks if the values match. `is` asks if both names point at the same object. Use `is` for `None` and for nothing else in this course.

```python
category = None
if category is None:
    print("no filter")
```

```layers
if | Choose a path
for | Walk a known collection
return | Leave the function with a value
Name | Points at an object. It is not the object.
Mutable | A dict or list shared by two names changes for both
Default list | Created once. Use None, then create the list inside.
```

```flow
Read the input | category is None or a string
Branch | None returns every item
Loop | Compare each item's category
Return | A new list, or None when nothing matched
Caller | Turns None into 404. The loop does not know about HTTP.
```

## Do this once

Write `find_item`. Call it with id `2` and with id `99`. Print the result of each. Then make a dict, assign a second name, change a field through the second name, and print the first. You should be able to predict the print before you run it.
