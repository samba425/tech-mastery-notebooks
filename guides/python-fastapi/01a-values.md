# Values, types, and text

Every later lesson is these objects moving through a function. Run each block in a file named `try.py` with `python try.py`.

## Names point at objects

```python
price = 40
name = "masala chai"
available = True
missing = None

print(type(price))      # <class 'int'>
print(type(name))       # <class 'str'>
print(type(available))  # <class 'bool'>
print(type(missing))    # <class 'NoneType'>
```

`None` means “no value,” not zero and not an empty string. A missing query parameter in FastAPI arrives as `None` when you type it `str | None`.

## Numbers

```python
price = 40
gst = price * 0.05
total = price + gst
print(total)            # 42.0
print(total == 42)      # True
print(10 / 4)           # 2.5   true division
print(10 // 4)          # 2     whole divisions only
print(10 % 4)           # 2     remainder
```

Money in these notes is a `float` because the chai menu stores `price: float`. For a real payments service you would use integer paise or `Decimal`. Say that if an interviewer asks about `0.1 + 0.2`.

## Text

```python
item = "Masala Chai"
category = "chai"

print(item.lower())                 # masala chai
print(category == "CHAI".lower())   # True
print(f"{item} costs {price}")      # Masala Chai costs 40
print("chai" in item.lower())       # True
print(len("560001"))                # 6
print("560001".isdigit())           # True
```

The pincode route uses both checks: length is 6, and every character is a digit. `"5600ab".isdigit()` is `False`.

## Conversion fails loudly

```python
int("3")        # 3
int("abc")      # ValueError
```

FastAPI does this conversion for you when a path parameter is annotated `item_id: int`. `/menu/abc` becomes 422. You do not write the `int()` call.

## Truth

```python
category = None
if category:
    print("filter")
else:
    print("return the whole menu")
```

`None`, `0`, `""`, `[]`, and `{}` are false. Everything else is true. The chai menu uses this: no `category` means return every item.

```layers
Name | price = 40 stores an int
Type | int, str, bool, None, float
Check | len and isdigit decide a valid pincode
Convert | int("3") works, int("abc") raises
Branch | if category: decides filter or full list
```

```flow
Write the value | A name points at an object
Ask its type | type(price) is int
Build text | An f-string inserts the value
Test it | ==, in, isdigit, len
Decide | if uses truth, not only True and False
```

## Do this once

Write a function `valid_code(code: str) -> bool` that returns `True` only when `code` is six digits. That is the pincode rule, in Python, before FastAPI exists.
