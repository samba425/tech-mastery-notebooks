# Python interview questions

These are the questions that come before anyone asks you to code. Say the first sentence cleanly. Add the example only if they wait. The coding patterns lesson is the other half: twenty problems you should be able to write without looking.

Cover the answer with your hand, say it, then check. A correct answer you cannot say out loud does not count.

## What they are listening for

1. The first sentence is the definition, not a story.
2. You name the failure mode: the bug, the cost, or the case that breaks it.
3. You stop. Extra words are where wrong details sneak in.

---

## Values and names

**What is the difference between `is` and `==`?**
`==` asks whether the values are equal. `is` asks whether both names point at the same object. Use `is` for `None`, and `==` for everything else.

```python
a = [1]
b = [1]
print(a == b)   # True, same contents
print(a is b)   # False, two lists
print(a is None)  # the check you actually write
```

Don't say "is is faster so I use it for strings." CPython sometimes reuses small ints and short strings, so `is` can look true by accident and fail on the next run.

**Are arguments passed by value or by reference?**
Neither, in the textbook sense. The function receives a name for the same object. Rebinding the name (`n = 5`) stays inside the function. Mutating the object (`items.append(1)`) is visible to the caller.

```python
def rebind(n):
    n = n + 1

def mutate(items):
    items.append(1)

n, items = 1, []
rebind(n)
mutate(items)
print(n, items)   # 1 [1]
```

**What is mutable, and why does it matter?**
An int, str, tuple, and frozenset cannot be changed. A list, dict, and set can. A mutable object cannot be a dict key or a set element, because its hash would change while it sits in the bucket. A mutable default argument is created once, at function definition, and then shared by every call.

```python
def add(item, bag=[]):
    bag.append(item)
    return bag

print(add(1))   # [1]
print(add(2))   # [1, 2]  the same list came back
```

Say the fix: `bag=None`, then `bag = [] if bag is None else bag`.

**Why is `[[0] * 3] * 3` a trap, and what do you write instead?**
`[0] * 3` is safe because ints are immutable. Multiplying a list of lists copies the reference, so all three rows are one list.

```python
grid = [[0] * 3 for _ in range(3)]
```

**What is truthiness?**
`if x` is false for `None`, `0`, `0.0`, `""`, empty containers, and empty ranges of custom objects that define `__len__` or `__bool__`. A non-empty container is true even when its values are false. Check `is None` when zero or an empty string is a real answer.

**Why not use `float` for money?**
Binary floats cannot represent most decimals. `0.1 + 0.2` is not `0.3`. Use `decimal.Decimal` for money, or store paise as an int.

---

## Collections

**When do you pick a list, a tuple, a set, or a dict?**
A list is an ordered collection you will change. A tuple is a fixed record, and it can be a dict key. A set is unique values with O(1) membership. A dict is a key to a value, also O(1) on average. "In" on a list is a scan, O(n). That is the usual reason a nested loop is slow.

**What can be a dict key?**
Anything hashable: a value that does not change and implements `__hash__`. Ints, strings, tuples of hashables. Not lists, not dicts. If you define `__eq__` you must define `__hash__` too, or set `__hash__ = None` and accept that the object cannot be a key.

**Does a dict keep order?**
Yes, insertion order, and that has been a language guarantee since 3.7. `list(dict.fromkeys(items))` is how you drop duplicates and keep the first-seen order. Do not rely on a set for order.

**`get` or `[]`?**
`d[key]` raises `KeyError` when the key is missing, which is what you want if a missing key is a bug. `d.get(key, default)` returns the default, which is what you want while counting. `setdefault` returns the existing value or stores the default and returns it. `collections.defaultdict(int)` makes the counting line `counts[x] += 1`.

**What is a `Counter`?**
A dict subclass that counts hashable items. `Counter(items).most_common(3)` is the top three. Write the loop first in an interview if they ask how it works, then name `Counter`.

**`sort` or `sorted`?**
`items.sort()` sorts in place and returns `None`. `sorted(items)` returns a new list and leaves the old one. Both take `key=` and `reverse=`. The sort is stable, so equal keys keep their original order. To sort by score descending and name ascending, return a tuple key: `(-score, name)`.

**What does a heap give you that sorting does not?**
`heapq` is a min-heap. The smallest item is at index 0, and push and pop are O(log n). Top-k is a heap of size k, O(n log k), instead of sorting everything. There is no max-heap. Push negative numbers, or use `nlargest`.

**What is a deque for?**
A list is O(n) to insert or pop at the front. `collections.deque` is O(1) at both ends. Use it for a queue or a sliding window of the last n items. `popleft` is the method people forget and replace with `pop(0)`.

---

## Functions

**What do `*args` and `**kwargs` mean?**
In a definition, `*args` collects extra positional arguments into a tuple and `**kwargs` collects extra keyword arguments into a dict. In a call, `*pair` unpacks a sequence into positional arguments and `**row` unpacks a dict into keywords. `zip(*columns)` is the second meaning: each column list becomes one argument to `zip`.

**What is a closure?**
An inner function that remembers variables from the function that built it. The loop version is the trap: every lambda sees the same variable, which has its final value by the time they run.

```python
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])   # [2, 2, 2]
```

Bind the current value as a default argument: `lambda i=i: i`.

**What is a decorator?**
A function that takes a function and returns a function, usually a wrapper. `@logged` above `def f` is `f = logged(f)`. Put `@functools.wraps(func)` on the wrapper or you lose the original name and docstring, and FastAPI's docs and debuggers show `wrapper` instead of the route.

**What is `yield`, and how is it different from `return`?**
`return` sends one value and the function is over. `yield` sends one value and pauses, so the next loop step resumes after it. A function with `yield` returns a generator. Nothing inside it runs until you iterate. That is how you stream a large file or a page of rows without holding all of them.

**Iterator or iterable?**
An iterable has `__iter__` and can be walked: a list, a dict, a file. An iterator also has `__next__` and remembers where it is. `iter(items)` makes one. A generator is an iterator. You can walk an iterator once. A second `for` over it does nothing.

**What is the difference between a comprehension and a generator expression?**
`[x*x for x in nums]` builds the whole list now. `(x*x for x in nums)` builds nothing until you pull values. Use the generator when the sequence is large or you might stop early. A dict comprehension is `{k: v for ...}`, a set comprehension is `{x for ...}`.

---

## Classes

**`__str__` or `__repr__`?**
`__str__` is for people: what `print` shows. `__repr__` is for developers: an unambiguous text, ideally one you could paste back into Python. If you only write one, write `__repr__`. `print` falls back to it.

**`__init__` or `__new__`?**
`__new__` creates the object and is rarely yours to write. `__init__` fills in the object `__new__` just created. Interviews that ask this want to hear that you almost always want `__init__`.

**Class variable or instance variable?**
A class variable lives on the class and is shared. An instance variable is set on `self` and belongs to one object. The bug is assigning a mutable class variable, such as `tags = []`, and then appending. Every instance shares that list. Assign `self.tags = []` inside `__init__`.

**What does `super()` do?**
It calls the next method in the method resolution order, not "the parent" in a simple tree. With single inheritance that is the parent. With a diamond, the MRO is what keeps each class's method running once. You call `super().__init__()` so the parent actually initialises its own fields.

**`staticmethod` or `classmethod`?**
A staticmethod gets no automatic first argument. It is a function parked on the class. A classmethod gets `cls` and can build an instance, which makes it the right alternative constructor: `User.from_row(row)`. An ordinary method gets `self`.

**What is a dataclass for?**
`@dataclass` writes `__init__`, `__eq__`, and `__repr__` from the fields you declared. `frozen=True` makes instances immutable and hashable if every field is. Use it for a record. Use a normal class when you need invariants checked in `__init__` or behaviour that is more than stored data.

**What is a property?**
A method that looks like an attribute. Use it when reading a value should compute something, or when setting it must check a rule, without making callers switch from `user.age` to `user.get_age()`.

---

## Errors, files, and modules

**What runs in `try`, `except`, `else`, and `finally`?**
`try` is the code that might fail. `except` handles the type you named. `else` runs when nothing was raised, which is the right place for code that should not be protected by the same except. `finally` runs on the way out, success or failure, and is where you close a resource if you are not using `with`.

Catch the narrowest type. `except Exception` hides bugs. A bare `except:` also catches `KeyboardInterrupt`.

**What is a context manager?**
An object with `__enter__` and `__exit__`, used through `with`. `__exit__` runs even when the block raises, so the file or the lock is released. `with open(path, encoding="utf-8") as f` is the one to write. A generator becomes one with `@contextmanager`: the code before `yield` is enter, the code after is exit.

**How do you read a file without loading it all?**
Iterate the file object. Each step is one line, and the file is the buffer.

```python
with open(path, encoding="utf-8") as f:
    for line in f:
        handle(line.rstrip("\n"))
```

`f.read()` is for a file you know is small.

**What does `if __name__ == "__main__"` mean?**
`__name__` is `"__main__"` when you run the file, and the module name when another file imports it. The guard keeps demo code from running on import.

**What is a circular import, and how do you break it?**
`a` imports `b` while `b` is still importing `a`, so a name is missing. Move the shared types to a third module, or import inside the function that needs it. The function import is a patch. The third module is the fix.

**Where do dependencies go?**
A virtual environment per project, `python -m venv .venv`, and a `requirements.txt` you can reinstall. Never `sudo pip install` into the system Python. Pin versions for an app you ship. A library declares a range.

---

## Concurrency

**What is the GIL, in one sentence you can defend?**
The global interpreter lock lets one thread run Python bytecode at a time in a process. Threads still help for waiting, because a thread releases the lock while it waits on the network or on disk. They do not speed up pure Python computation. That needs processes, or a library that releases the lock in C, such as NumPy.

**Thread, process, or async?**
A thread waits on I/O and shares memory, so you need a lock around shared data. A process has its own GIL and its own memory, so it uses CPU cores, and you pass messages instead of sharing a list. Async is one thread and many tasks, and it only helps when every wait is an `await`. One `time.sleep` or a blocking database call freezes all of them.

**What is a race?**
Two threads read a counter, add one, and write it back. Both read 5, both write 6, and an increment is lost. A `threading.Lock` around the read-modify-write makes one of them wait. Do not hold the lock while you call the network.

**What does `asyncio.gather` do?**
It starts the awaitables together and waits until all of them finish. Two independent network calls overlap. It does not make CPU work parallel, and one exception by default cancels the rest. `return_exceptions=True` collects the errors instead.

**Why must you await a coroutine?**
Calling an `async def` function returns a coroutine object and runs nothing. `await` is what runs it. A missing await is a warning and a bug that looks like the function returned None.

---

## Cost, said simply

| Operation | Usual cost | Say this |
| --- | --- | --- |
| `x in some_list` | O(n) | a scan |
| `x in some_set` or `d[key]` | O(1) average | a hash lookup |
| `list.append` | O(1) amortized | fine in a loop |
| `list.insert(0, x)` or `pop(0)` | O(n) | use a deque |
| `list` slice copy | O(k) | a new list of k items |
| sort | O(n log n) | Timsort, stable |
| heap push of size k | O(log k) | how top-k stays cheap |
| string `+` in a loop | O(n²) copies | `"".join(parts)` |

Hash tables degrade when everything lands in one bucket. You say "O(1) on average" and you do not promise worst case.

**How does a dict stay O(1)?**
The key is hashed, the hash picks a slot, and equality checks the few keys that landed there. The table grows and rehashes when it fills. The cost is memory and the rule that keys cannot change.

---

## Small things you will be asked to write

Say the approach, then write it. Each of these is under fifteen lines.

**First non-repeating character.** Count with `Counter`, then walk the original string so the order is the string's order, and return the first character whose count is 1. Walking the Counter instead of the string loses that order.

**Two numbers that add up to a target, return the indexes.** One pass, a dict of value to index. For each number look up `target - num` before you store the current index, so a number cannot pair with itself.

**Detect a cycle in a linked list.** Two pointers, slow moves one step and fast moves two. If they meet, there is a cycle. If fast runs out, there is not. O(n) time, O(1) memory. A set of seen nodes also works and uses memory.

**Valid parentheses.** A stack. Push opening brackets. On a closing bracket, the stack must be non-empty and the top must be the matching opener, then pop. Valid means the stack is empty at the end.

**Merge two sorted lists.** A pointer into each, append the smaller, then extend with whichever list remains. Do not sort the concatenation. That throws away the fact they are sorted.

**Binary search.** Only on a sorted list. `lo` and `hi`, mid is `(lo + hi) // 2`, throw away the half that cannot hold the target. Loop while `lo <= hi`. Say O(log n) and say it is wrong on unsorted input. `bisect.bisect_left` is the library version.

**FizzBuzz, the version that does not embarrass you.** Loop, and test 15 before 3 and 5. Testing 3 first prints Fizz for 15.

---

## A thirty-minute drill

1. Say `is` versus `==`, the mutable default, and the GIL without looking.
2. Write two-sum and the bracket stack from a blank file. Run them.
3. Explain list versus deque, and dict versus set, with the cost.
4. Explain thread versus process versus async with one example of each going wrong: a lost increment, a shared list that was not shared, and `time.sleep` inside `async def`.
5. Tomorrow, do the drill again before you read this page.
