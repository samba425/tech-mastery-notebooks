# Python interview patterns

Twenty patterns cover about 90% of Python coding questions in interviews. The shape is always the same: the obvious solution works but is slow, and one data structure makes it fast. Learn to name the pattern from the question's wording.

These examples follow Ankit Bansal's *20 Python Patterns That Solve 90% of Interview Questions* ([namastesql.com](https://namastesql.com)). Each section gives the full solution in the order the video builds it:

1. **The question and the data** — a small, real-looking input.
2. **The simple way** — the first thing you think of. Correct, and usually too slow.
3. **The pattern** — the version you should write in the interview.
4. **The trace** — press Play, or use Prev and Next. The highlighted line is the one running, the pointer (▲) moves over the input, a variable flashes when its value changes, and the note explains why.
5. **The follow-up** — the next thing the interviewer asks once the basic version works.

Every `print` below shows the output it actually produces.

## How to pick a pattern

| The question says | Reach for |
|---|---|
| how many times, most common, first unique | 1. Frequency counting |
| remove duplicates, keep order, first event per user | 2. Dedupe with a seen set |
| two numbers add up to, pair, their positions | 3. Two sum |
| total / max / list per category | 4. Group by key |
| in both, in either, only in one | 5. Set operations |
| sort by score then name, biggest first | 6. Custom sort key |
| top 3, k largest, k smallest | 7. Top-K |
| second largest, no sorting | 8. One pass, two trackers |
| palindrome, reverse in place | 9. Two pointers |
| best sum of k days in a row | 10. Sliding window |
| sum of day a to day b, first day a target is hit | 11. Prefix sum |
| longest run of consecutive days | 12. Streak starts |
| overlapping bookings, merge ranges | 13. Merge intervals |
| balanced brackets, nesting depth | 14. Stack |
| nested JSON to flat keys, read a path | 15. Recursion with a prefix |
| parse log lines, skip broken lines, average | 16. Split, guard, aggregate |
| attach a price from another list | 17. Dict lookup join |
| batches of N, upload in chunks | 18. Chunking |
| dict of lists ↔ list of dicts | 19. Reshape with zip |
| find in a sorted list, first position | 20. Binary search |

```flow
Read the question | Underline the nouns (pages, sales, bookings) and the verb (count, find, merge).
Write the simple way first | It proves you understand the problem and gives you something to test against.
Name the waste | Say which repeated work the simple way does: scanning the list again, summing the window again.
Replace that work with the pattern | A dict or set for lookups, a window or prefix for sums, a heap for top-k.
Trace a tiny input | Walk 4–6 items by hand, exactly like the traces on this page.
State the cost | Say the time and space of both versions before the interviewer asks.
```

The tool behind most of these is a **dict or a set**: both answer "have I seen this?" in O(1) on average, which turns an O(n²) double loop into one O(n) pass.

---

## 1. Frequency counting

**The question.** Count how many times each page was visited, then find the most visited page.

```python
pages = ["home", "cart", "home", "blog", "cart", "home"]

counts = {}
for page in pages:
    if page in counts:
        counts[page] += 1
    else:
        counts[page] = 1
print(counts)   # {'home': 3, 'cart': 2, 'blog': 1}
```

This works, but the `if`/`else` is noise: both branches do the same thing with a different starting number. `dict.get` returns a default when the key is missing, so one line covers both.

```python
counts = {}
for page in pages:
    counts[page] = counts.get(page, 0) + 1

top_page = max(counts, key=counts.get)
print(top_page)   # home
```

```trace
{
  "title": "Count each page, then pick the biggest count",
  "input": { "name": "pages", "items": ["home", "cart", "home", "blog", "cart", "home"] },
  "code": [
    "counts = {}",
    "for page in pages:",
    "    counts[page] = counts.get(page, 0) + 1",
    "top_page = max(counts, key=counts.get)"
  ],
  "steps": [
    { "line": 1, "vars": { "counts": "{}" }, "note": "An empty dict. Keys will be page names, values will be how many times we have seen each one." },
    { "line": 3, "ptr": { "page": 0 }, "vars": { "page": "'home'", "counts": "{'home': 1}" }, "note": "'home' is new, so counts.get('home', 0) returns the default 0. Store 0 + 1 = 1." },
    { "line": 3, "ptr": { "page": 1 }, "vars": { "page": "'cart'", "counts": "{'home': 1, 'cart': 1}" }, "note": "'cart' is new too. Same line, same default." },
    { "line": 3, "ptr": { "page": 2 }, "vars": { "page": "'home'", "counts": "{'home': 2, 'cart': 1}" }, "note": "'home' exists now. get returns 1, so we store 2. No if/else needed." },
    { "line": 3, "ptr": { "page": 3 }, "vars": { "page": "'blog'", "counts": "{'home': 2, 'cart': 1, 'blog': 1}" }, "note": "'blog' is new: stored as 1." },
    { "line": 3, "ptr": { "page": 4 }, "vars": { "page": "'cart'", "counts": "{'home': 2, 'cart': 2, 'blog': 1}" }, "note": "Second 'cart': 1 + 1 = 2." },
    { "line": 3, "ptr": { "page": 5 }, "vars": { "page": "'home'", "counts": "{'home': 3, 'cart': 2, 'blog': 1}" }, "note": "Third 'home'. One pass over the list and the counting is done." },
    { "line": 4, "mark": [0, 2, 5], "vars": { "top_page": "'home'" }, "note": "max walks the keys and compares them using counts.get, so it compares 3, 2, 1. It returns the key with the biggest count: 'home'." }
  ]
}
```

**Why it is fast.** Each lookup is O(1), so the whole count is O(n). A nested loop that counts each page from scratch is O(n²).

**The built-in.** `from collections import Counter` does the loop for you. `Counter(pages).most_common(1)` returns `[('home', 3)]`. Write the loop first, then mention `Counter`.

**Follow-up: the first character that appears only once.**

```python
from collections import Counter

s = "swiss"
char_counts = Counter(s)
for ch in s:
    if char_counts[ch] == 1:
        print(ch)   # w
        break
```

The loop over `s` (not over the Counter) keeps the original order, so the first unique character wins. `Counter` counts `w` once and `s` three times.

**Say this:** "One pass with a dict of counts, then max by value. O(n)."

**Mistake to avoid:** `counts[page] += 1` on a new key raises `KeyError`. Use `get(page, 0)` or `defaultdict(int)`.

Practice: [164 · Most Selling Product](https://namastesql.com/coding-problem/164-most-selling-product)

---

## 2. Remove duplicates, keep order

**The question.** Remove the duplicates, but keep each id in the order it first appeared.

```python
ids = [25, 8, 25, 30, 8, 14, 25]

seen = set()
result = []
for cid in ids:
    if cid not in seen:
        seen.add(cid)
        result.append(cid)

print(result)                       # [25, 8, 30, 14]
print(list(dict.fromkeys(ids)))     # [25, 8, 30, 14]
```

```trace
{
  "title": "A set remembers, a list keeps the order",
  "input": { "name": "ids", "items": [25, 8, 25, 30, 8, 14, 25] },
  "code": [
    "seen, result = set(), []",
    "for cid in ids:",
    "    if cid not in seen:",
    "        seen.add(cid)",
    "        result.append(cid)"
  ],
  "steps": [
    { "line": 1, "vars": { "seen": "set()", "result": "[]" }, "note": "Two containers, two jobs. The set answers 'seen it?' in O(1). The list keeps first-seen order, which a set does not promise." },
    { "line": 5, "ptr": { "cid": 0 }, "mark": [0], "vars": { "cid": 25, "seen": "{25}", "result": "[25]" }, "note": "25 is not in seen. Remember it and keep it." },
    { "line": 5, "ptr": { "cid": 1 }, "mark": [0, 1], "vars": { "cid": 8, "seen": "{25, 8}", "result": "[25, 8]" }, "note": "8 is new. Keep it." },
    { "line": 3, "ptr": { "cid": 2 }, "mark": [0, 1], "skip": [2], "vars": { "cid": 25 }, "note": "25 is already in seen. The if is False, so we skip it. Nothing changes." },
    { "line": 5, "ptr": { "cid": 3 }, "mark": [0, 1, 3], "skip": [2], "vars": { "cid": 30, "seen": "{25, 8, 30}", "result": "[25, 8, 30]" }, "note": "30 is new. Keep it." },
    { "line": 3, "ptr": { "cid": 4 }, "mark": [0, 1, 3], "skip": [2, 4], "vars": { "cid": 8 }, "note": "8 was seen at index 1. Skip." },
    { "line": 5, "ptr": { "cid": 5 }, "mark": [0, 1, 3, 5], "skip": [2, 4], "vars": { "cid": 14, "seen": "{25, 8, 30, 14}", "result": "[25, 8, 30, 14]" }, "note": "14 is new. Keep it." },
    { "line": 3, "ptr": { "cid": 6 }, "mark": [0, 1, 3, 5], "skip": [2, 4, 6], "vars": { "cid": 25 }, "note": "25 again. Skip. Final result: [25, 8, 30, 14]." }
  ]
}
```

**Why it is fast.** `cid not in seen` is O(1) for a set. Checking against a list would be O(n), making the whole thing O(n²). **Cost:** O(n) time, O(n) space.

**The one-liner.** `list(dict.fromkeys(ids))`. Dicts keep insertion order (guaranteed since Python 3.7) and keys are unique, so this is the same algorithm.

**Follow-up: keep only the first event of each user.**

```python
events = [("u1", "home"), ("u2", "cart"), ("u1", "blog")]

seen_users = set()
for user, page in events:
    if user not in seen_users:
        seen_users.add(user)
        print(user, page)
# u1 home
# u2 cart
```

Tuple unpacking splits each event into `user` and `page`. `u1`'s second event is dropped because the user is already in the set.

**Say this:** "A set for membership, a list for order. One pass."

**Mistake to avoid:** `list(set(ids))` removes duplicates but loses the order.

Practice: [186 · Remove Duplicates from a Sorted Array](https://namastesql.com/coding-problem/186-remove-duplicates-from-a-sorted-array)

---

## 3. Two sum

**The question.** Do any two numbers add up to the target? Return `True` or `False`.

```python
nums = [8, 3, 11, 5, 7]
target = 12
```

**The simple way** tries every pair. It is correct and it is O(n²).

```python
def has_pair_simple(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return True
    return False

print(has_pair_simple(nums, target))   # True
```

**The pattern** asks one question per number: "have I already seen the number that would complete the pair?"

```python
def has_pair_with_sum(nums, target):
    seen = set()
    for num in nums:
        complement = target - num
        if complement in seen:
            return True
        seen.add(num)
    return False

print(has_pair_with_sum(nums, target))    # True
print(has_pair_with_sum([1, 2, 4], 10))   # False
print(has_pair_with_sum([6], 12))         # False
```

```trace
{
  "title": "Ask: have I already seen my complement?",
  "input": { "name": "nums  (target = 12)", "items": [8, 3, 11, 5, 7] },
  "code": [
    "seen = set()",
    "for num in nums:",
    "    complement = target - num",
    "    if complement in seen:",
    "        return True",
    "    seen.add(num)",
    "return False"
  ],
  "steps": [
    { "line": 1, "vars": { "target": 12, "seen": "set()" }, "note": "seen holds every number we have already passed. For each new number we look for its complement: target - num." },
    { "line": 3, "ptr": { "num": 0 }, "vars": { "num": 8, "complement": 4 }, "note": "8 needs 12 - 8 = 4. Is 4 in seen? No, seen is empty." },
    { "line": 6, "ptr": { "num": 0 }, "vars": { "seen": "{8}" }, "note": "No partner yet. Add 8 so a later number can pair with it." },
    { "line": 3, "ptr": { "num": 1 }, "vars": { "num": 3, "complement": 9 }, "note": "3 needs 9. Not in {8}." },
    { "line": 6, "ptr": { "num": 1 }, "vars": { "seen": "{8, 3}" }, "note": "Add 3." },
    { "line": 3, "ptr": { "num": 2 }, "vars": { "num": 11, "complement": 1 }, "note": "11 needs 1. Not in {8, 3}." },
    { "line": 6, "ptr": { "num": 2 }, "vars": { "seen": "{8, 3, 11}" }, "note": "Add 11." },
    { "line": 5, "ptr": { "num": 3 }, "mark": [3, 4], "vars": { "num": 5, "complement": 7 }, "note": "5 needs 7, and 7 has not been seen yet. Add 5." },
    { "line": 6, "ptr": { "num": 3 }, "vars": { "seen": "{8, 3, 11, 5}" }, "note": "seen now holds 5, which is exactly what the next number needs." },
    { "line": 5, "ptr": { "num": 4 }, "mark": [3, 4], "vars": { "num": 7, "complement": 5 }, "note": "7 needs 5, and 5 IS in seen. 5 + 7 = 12. Return True immediately — we never look further." }
  ]
}
```

**Why it is fast.** Each number asks one O(1) question instead of checking every other number. **Cost:** O(n) time, O(n) space.

**Follow-up: return the positions, not just True.**

```python
def pair_indices(nums, target):
    index_of = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in index_of:
            return [index_of[complement], i]
        index_of[num] = i
    return []

print(pair_indices(nums, target))   # [3, 4]
```

A dict instead of a set, because now we need to remember *where* each number was. `index_of[5]` is 3, so the answer is `[3, 4]`.

**Say this:** "For each number, check whether target minus it is already in a set. One pass, O(n)."

**Mistake to avoid:** adding `num` to `seen` *before* the check. With target 12 and num 6, the 6 would pair with itself.

Practice: [181 · Target Sum](https://namastesql.com/coding-problem/181-target-sum)

---

## 4. Group by key

**The question.** Total sales for each city.

```python
sales = [
    ("Delhi", 20),
    ("Mumbai", 15),
    ("Delhi", 10),
    ("Jaipur", 5),
    ("Mumbai", 20),
]
```

**The simple way** finds each city's rows by scanning the whole list again. Correct, and O(cities × rows).

```python
def total_by_city_simple(sales):
    totals = {}
    for city, _ in sales:
        if city not in totals:
            totals[city] = 0
            for c, amount in sales:
                if c == city:
                    totals[city] += amount
    return totals

print(total_by_city_simple(sales))   # {'Delhi': 30, 'Mumbai': 35, 'Jaipur': 5}
```

**The pattern** keeps one bucket per city and adds to it as it goes. This is SQL's `GROUP BY`.

```python
def total_by_city(sales):
    totals = {}
    for city, amount in sales:
        if city not in totals:
            totals[city] = 0
        totals[city] += amount
    return totals

print(total_by_city(sales))   # {'Delhi': 30, 'Mumbai': 35, 'Jaipur': 5}
print(total_by_city([]))      # {}
```

```trace
{
  "title": "One bucket per city, filled in a single pass",
  "input": { "name": "sales", "items": ["Delhi 20", "Mumbai 15", "Delhi 10", "Jaipur 5", "Mumbai 20"] },
  "code": [
    "totals = {}",
    "for city, amount in sales:",
    "    if city not in totals:",
    "        totals[city] = 0",
    "    totals[city] += amount"
  ],
  "steps": [
    { "line": 1, "vars": { "totals": "{}" }, "note": "One bucket per city. The dict is the GROUP BY; the += is the SUM." },
    { "line": 4, "ptr": { "row": 0 }, "vars": { "city": "'Delhi'", "amount": 20, "totals": "{'Delhi': 0}" }, "note": "Tuple unpacking splits the row into city and amount. Delhi has no bucket yet, so start one at 0." },
    { "line": 5, "ptr": { "row": 0 }, "vars": { "totals": "{'Delhi': 20}" }, "note": "Add the amount: Delhi = 20." },
    { "line": 5, "ptr": { "row": 1 }, "vars": { "city": "'Mumbai'", "amount": 15, "totals": "{'Delhi': 20, 'Mumbai': 15}" }, "note": "New city Mumbai: create its bucket, then add 15." },
    { "line": 5, "ptr": { "row": 2 }, "vars": { "city": "'Delhi'", "amount": 10, "totals": "{'Delhi': 30, 'Mumbai': 15}" }, "note": "Delhi already has a bucket, so the if is skipped. 20 + 10 = 30." },
    { "line": 5, "ptr": { "row": 3 }, "vars": { "city": "'Jaipur'", "amount": 5, "totals": "{'Delhi': 30, 'Mumbai': 15, 'Jaipur': 5}" }, "note": "Jaipur is new: 5." },
    { "line": 5, "ptr": { "row": 4 }, "vars": { "city": "'Mumbai'", "amount": 20, "totals": "{'Delhi': 30, 'Mumbai': 35, 'Jaipur': 5}" }, "note": "15 + 20 = 35. One pass, one bucket per city." }
  ]
}
```

**Cost:** O(n) time, O(cities) space. `defaultdict(int)` removes the `if` entirely.

**Follow-up: the best single sale per city, not the total.**

```python
def best_by_city(sales):
    best = {}
    for city, amount in sales:
        if city not in best or amount > best[city]:
            best[city] = amount
    return best

print(best_by_city(sales))   # {'Delhi': 20, 'Mumbai': 20, 'Jaipur': 5}
```

Same loop, different update: keep the amount only when it beats what is stored. For "list per key", use `defaultdict(list)` and `.append`.

**Say this:** "A dict keyed by the group, updated once per row — GROUP BY in one pass."

**Mistake to avoid:** `itertools.groupby` only groups *adjacent* equal keys. It needs sorted input; a dict does not.

Practice: [169 · Maximum Reading Score](https://namastesql.com/coding-problem/169-maximum-reading-score)

---

## 5. Set operations

**The question.** Which customers bought in both January and February? Keep January's order.

```python
jan = ["Asha", "Ravi", "Neha", "John"]
feb = ["Ravi", "Sara", "John", "Tom"]

def both_months_simple(jan, feb):
    return [name for name in jan if name in feb]

print(both_months_simple(jan, feb))   # ['Ravi', 'John']
```

`name in feb` scans the whole list every time, so this is O(n × m). Turn February into a set once.

```python
def ordered_both_months(jan, feb):
    feb_set = set(feb)
    both = []
    for name in jan:
        if name in feb_set:
            both.append(name)
    return both

print(ordered_both_months(jan, feb))        # ['Ravi', 'John']
print(ordered_both_months(["Asha"], ["Tom"]))  # []
```

```trace
{
  "title": "Turn one side into a set, then ask 'in?'",
  "input": { "name": "jan   (feb = Ravi, Sara, John, Tom)", "items": ["Asha", "Ravi", "Neha", "John"] },
  "code": [
    "feb_set = set(feb)",
    "both = []",
    "for name in jan:",
    "    if name in feb_set:",
    "        both.append(name)"
  ],
  "steps": [
    { "line": 1, "vars": { "feb_set": "{'Ravi', 'Sara', 'John', 'Tom'}" }, "note": "Build the set once, in O(len(feb)). Every 'in' check after this is O(1)." },
    { "line": 2, "vars": { "both": "[]" }, "note": "both collects names found in both months, in January's order." },
    { "line": 4, "ptr": { "name": 0 }, "skip": [0], "vars": { "name": "'Asha'" }, "note": "Is Asha in the February set? No." },
    { "line": 5, "ptr": { "name": 1 }, "skip": [0], "mark": [1], "vars": { "name": "'Ravi'", "both": "['Ravi']" }, "note": "Ravi is. Keep the name, in January's position." },
    { "line": 4, "ptr": { "name": 2 }, "skip": [0, 2], "mark": [1], "vars": { "name": "'Neha'" }, "note": "Neha? No." },
    { "line": 5, "ptr": { "name": 3 }, "skip": [0, 2], "mark": [1, 3], "vars": { "name": "'John'", "both": "['Ravi', 'John']" }, "note": "John is. Done: ['Ravi', 'John']." }
  ]
}
```

**When order does not matter, the operators are one line each.**

```python
a, b = set(jan), set(feb)
print(sorted(a & b))   # ['John', 'Ravi']                      in both
print(sorted(a | b))   # ['Asha', 'John', 'Neha', 'Ravi', 'Sara', 'Tom']  in either
print(sorted(a - b))   # ['Asha', 'Neha']                      only in January
```

`a ^ b` gives the names in exactly one of the two. Sets drop duplicates and order, which is why the ordered version above uses a list.

**Cost:** O(n + m) instead of O(n × m).

**Say this:** "Convert the lookup side to a set so each membership test is O(1)."

**Mistake to avoid:** `if name in feb` inside a loop when `feb` is a list. That hides an O(n²).

Practice: [178 · Union of Two Arrays](https://namastesql.com/coding-problem/178-union-of-two-arrays)

---

## 6. Custom sort

**The question.** Rank students: highest score first. Same score? Sort by name, A to Z.

```python
students = [("Ravi", 72), ("Asha", 90), ("John", 72), ("Neha", 85)]

def sort_key(student):
    name, score = student
    return (-score, name)

def rank_students(students):
    return sorted(students, key=sort_key)

print(rank_students(students))
# [('Asha', 90), ('Neha', 85), ('John', 72), ('Ravi', 72)]

print(rank_students([("Tom", 60), ("Sara", 60)]))
# [('Sara', 60), ('Tom', 60)]
```

```trace
{
  "title": "A tuple key: Python compares tuples left to right",
  "input": { "name": "students", "items": ["Ravi 72", "Asha 90", "John 72", "Neha 85"] },
  "code": [
    "def sort_key(student):",
    "    name, score = student",
    "    return (-score, name)",
    "ranked = sorted(students, key=sort_key)"
  ],
  "steps": [
    { "line": 3, "ptr": { "row": 0 }, "vars": { "key(Ravi)": "(-72, 'Ravi')" }, "note": "sorted calls sort_key once per row. Ravi's key is (-72, 'Ravi'). The minus turns 'highest first' into ordinary ascending order." },
    { "line": 3, "ptr": { "row": 1 }, "vars": { "key(Asha)": "(-90, 'Asha')" }, "note": "Asha → (-90, 'Asha'). -90 is smaller than -72, so Asha comes first." },
    { "line": 3, "ptr": { "row": 2 }, "vars": { "key(John)": "(-72, 'John')" }, "note": "John → (-72, 'John'). Same first value as Ravi, so the name decides." },
    { "line": 3, "ptr": { "row": 3 }, "vars": { "key(Neha)": "(-85, 'Neha')" }, "note": "Neha → (-85, 'Neha'). -85 sits between -90 and -72." },
    { "line": 4, "mark": [0, 1, 2, 3], "vars": { "ranked": "[Asha 90, Neha 85, John 72, Ravi 72]" }, "note": "Tuples compare the first item and only look at the second on a tie. So 90, then 85, then the two 72s with 'John' before 'Ravi'." }
  ]
}
```

**The same thing as a lambda**, which is how you write it once the idea is clear:

```python
ranked = sorted(students, key=lambda s: (-s[1], s[0]))
```

**Why it works.** Tuple comparison is lexicographic, and negating a number reverses only that field. **Cost:** O(n log n). Python's sort (Timsort) is **stable**: equal keys keep their original order.

When a field cannot be negated (a string you want Z→A), sort twice, least important key first, and let stability do the rest.

**Say this:** "The key returns a tuple: negative score for descending, name to break ties."

**Mistake to avoid:** `reverse=True` with `(score, name)` also reverses the names, so ties come out Z→A.

Practice: [166 · ETL Job Balancing](https://namastesql.com/coding-problem/166-etl-job-balancing)

---

## 7. Top-K

**The question.** Find the top 3 best-selling products, most sold first.

```python
sales = {"pencil": 40, "book": 75, "lamp": 90, "cup": 20, "mug": 65}
```

**The simple way** sorts everything and slices. Fine for small data, O(n log n).

```python
def top_k_simple(sales, k):
    ranked = sorted(sales.items(), key=lambda p: p[1], reverse=True)
    return ranked[:k]

print(top_k_simple(sales, 3))   # [('lamp', 90), ('book', 75), ('mug', 65)]
```

**The pattern** uses a heap, which only tracks the k best. `heapq.nlargest` does the bookkeeping.

```python
import heapq

def top_k(sales, k):
    pairs = sales.items()
    return heapq.nlargest(k, pairs, key=lambda p: p[1])

print(top_k(sales, 3))                     # [('lamp', 90), ('book', 75), ('mug', 65)]
print(top_k({"pencil": 40, "cup": 20}, 3)) # [('pencil', 40), ('cup', 20)]
```

Asking for 3 from 2 items simply returns both. Nothing crashes.

```trace
{
  "title": "A box of k; drop the weakest whenever it overflows",
  "input": { "name": "sales  (k = 3)", "items": ["pencil 40", "book 75", "lamp 90", "cup 20", "mug 65"] },
  "code": [
    "box = []",
    "for name, sold in sales.items():",
    "    heapq.heappush(box, (sold, name))",
    "    if len(box) > k:",
    "        heapq.heappop(box)   # drop the weakest"
  ],
  "steps": [
    { "line": 1, "vars": { "box": "[]" }, "note": "A heap keeps its smallest value at box[0], and push and pop cost O(log k). So box[0] is always the weakest of the current top k. heapq.nlargest does exactly this." },
    { "line": 3, "ptr": { "x": 0 }, "vars": { "box": "[(40, pencil)]" }, "note": "Push pencil, 40. One item, under k." },
    { "line": 3, "ptr": { "x": 1 }, "vars": { "box": "[(40, pencil), (75, book)]" }, "note": "Push book, 75." },
    { "line": 3, "ptr": { "x": 2 }, "vars": { "box": "[(40, pencil), (75, book), (90, lamp)]" }, "note": "Push lamp, 90. The box is now full at k = 3, and pencil is the weakest." },
    { "line": 5, "ptr": { "x": 3 }, "vars": { "box": "[(65, mug), (75, book), (90, lamp)]", "dropped": "cup 20" }, "note": "cup sold 20. Push it, then pop the smallest: cup leaves straight away because 20 loses to 40." },
    { "line": 5, "ptr": { "x": 4 }, "mark": [1, 2, 4], "vars": { "box": "[(65, mug), (75, book), (90, lamp)]", "dropped": "pencil 40" }, "note": "mug sold 65. Push it and pop pencil (40). The box holds lamp 90, book 75, mug 65 — the top 3." }
  ]
}
```

**Cost:** O(n log k) time and O(k) space. Worth it when k is small and n is large; for five products, sorting is clearer.

**The other direction:**

```python
print(heapq.nsmallest(2, sales.items(), key=lambda p: p[1]))
# [('cup', 20), ('pencil', 40)]
```

**Say this:** "A min-heap of size k: push each item, pop when it grows past k. O(n log k)."

**Mistake to avoid:** `heapq` is a *min*-heap only. For a max-heap you push negated values.

Practice: [169 · Maximum Reading Score](https://namastesql.com/coding-problem/169-maximum-reading-score)

---

## 8. Second highest

**The question.** The second largest number. Repeats count once. Return `None` if there is no second. No sorting.

```python
nums = [10, 4, 7, 9, 12, 12]
```

**The simple way** finds the max, throws it away, and finds the max again.

```python
def second_largest_simple(nums):
    largest = max(nums)
    smaller = [n for n in nums if n < largest]
    return max(smaller) if smaller else None

print(second_largest_simple(nums))   # 10
```

Two passes and an extra list. One pass with two variables does it.

```python
def second_largest(nums):
    largest = second = float("-inf")
    for n in nums:
        if n > largest:
            second = largest
            largest = n
        elif largest > n > second:
            second = n
    return None if second == float("-inf") else second

print(second_largest(nums))          # 10
print(second_largest([5, 5, 5]))     # None
print(second_largest([-3, -1, -7]))  # -3
```

```trace
{
  "title": "Two trackers, one pass",
  "input": { "name": "nums", "items": [10, 4, 7, 9, 12, 12] },
  "code": [
    "largest = second = float('-inf')",
    "for n in nums:",
    "    if n > largest:",
    "        second = largest",
    "        largest = n",
    "    elif largest > n > second:",
    "        second = n"
  ],
  "steps": [
    { "line": 1, "vars": { "largest": "-inf", "second": "-inf" }, "note": "Both start at negative infinity, so any real number beats them. This also handles all-negative input." },
    { "line": 5, "ptr": { "n": 0 }, "vars": { "n": 10, "largest": 10, "second": "-inf" }, "note": "10 > -inf. The old largest slides down to second and 10 becomes largest." },
    { "line": 6, "ptr": { "n": 1 }, "vars": { "n": 4 }, "note": "4 is not bigger than 10, and 10 > 4 > -inf is True." },
    { "line": 7, "ptr": { "n": 1 }, "vars": { "second": 4 }, "note": "So 4 becomes second." },
    { "line": 7, "ptr": { "n": 2 }, "vars": { "n": 7, "second": 7 }, "note": "10 > 7 > 4. 7 takes second place." },
    { "line": 7, "ptr": { "n": 3 }, "vars": { "n": 9, "second": 9 }, "note": "10 > 9 > 7. 9 takes second place." },
    { "line": 5, "ptr": { "n": 4 }, "vars": { "n": 12, "largest": 12, "second": 10 }, "note": "12 > 10. The old largest, 10, is pushed down to second. That is why we update second BEFORE largest." },
    { "line": 6, "ptr": { "n": 5 }, "skip": [5], "vars": { "n": 12 }, "note": "12 is not > 12, and 12 > 12 > 10 is False. A duplicate of the largest is ignored, because the elif uses strict >. Answer: 10." }
  ]
}
```

**Cost:** O(n) time, O(1) space. `[5, 5, 5]` never moves `second` off `-inf`, so it returns `None`.

**Say this:** "Track largest and second in one pass; a new max pushes the old max down."

**Mistake to avoid:** `sorted(nums)[-2]` returns 12 here, not 10 — duplicates break it.

Practice: [163 · Second Largest Number](https://namastesql.com/coding-problem/163-second-largest-number)

---

## 9. Two pointers

**The question.** Does the word read the same forwards and backwards?

```python
word = "level"

def is_palindrome_simple(word):
    return word == word[::-1]

print(is_palindrome_simple(word))   # True
```

`word[::-1]` builds a reversed copy. Two pointers check the same thing without the copy.

```python
def is_palindrome(word):
    left, right = 0, len(word) - 1
    while left < right:
        if word[left] != word[right]:
            return False
        left += 1
        right -= 1
    return True

print(is_palindrome(word))        # True
print(is_palindrome("rocket"))    # False
```

```trace
{
  "title": "Walk inward from both ends",
  "input": { "name": "word", "items": ["l", "e", "v", "e", "l"] },
  "code": [
    "left, right = 0, len(word) - 1",
    "while left < right:",
    "    if word[left] != word[right]:",
    "        return False",
    "    left += 1",
    "    right -= 1",
    "return True"
  ],
  "steps": [
    { "line": 1, "ptr": { "left": 0, "right": 4 }, "vars": { "left": 0, "right": 4 }, "note": "One pointer at each end. No copy of the string is made." },
    { "line": 3, "ptr": { "left": 0, "right": 4 }, "mark": [0, 4], "note": "word[0] = 'l' and word[4] = 'l'. They match, so keep going." },
    { "line": 6, "ptr": { "left": 1, "right": 3 }, "mark": [0, 4], "vars": { "left": 1, "right": 3 }, "note": "Move both pointers one step inward." },
    { "line": 3, "ptr": { "left": 1, "right": 3 }, "mark": [0, 1, 3, 4], "note": "word[1] = 'e' and word[3] = 'e'. Match." },
    { "line": 6, "ptr": { "left": 2, "right": 2 }, "mark": [0, 1, 3, 4], "vars": { "left": 2, "right": 2 }, "note": "Both pointers meet at the middle 'v'." },
    { "line": 7, "ptr": { "left": 2, "right": 2 }, "mark": [0, 1, 2, 3, 4], "vars": { "result": true }, "note": "left < right is False, so the loop ends. Every pair matched: it is a palindrome. 'rocket' fails at the first pair, r against t, and returns False immediately." }
  ]
}
```

**Cost:** O(n) time, O(1) extra space, and it stops at the first mismatch.

**Follow-up: reverse a list in place.** Same two pointers, swapping as they move.

```python
def reverse_in_place(items):
    left, right = 0, len(items) - 1
    while left < right:
        items[left], items[right] = items[right], items[left]
        left += 1
        right -= 1
    return items

print(reverse_in_place([1, 2, 3, 4, 5]))   # [5, 4, 3, 2, 1]
```

**Say this:** "Two indices moving toward each other; stop at the first mismatch."

**Mistake to avoid:** `len(word)` instead of `len(word) - 1` is an `IndexError`.

Practice: [180 · Palindrome String](https://namastesql.com/coding-problem/180-palindrome-string)

---

## 10. Sliding window

**The question.** The best total over any k days in a row. Return `(best_total, start_day)`, with day 1 being the first day. Return `None` when there are not enough days.

```python
sales = [100, 200, 300, 400, 100, 50]
k = 3
```

**The simple way** re-sums every window.

```python
def peak_simple(sales, k):
    best = None
    for i in range(len(sales) - k + 1):
        total = sum(sales[i:i + k])
        if best is None or total > best[0]:
            best = (total, i + 1)
    return best

print(peak_simple(sales, k))   # (900, 2)
```

That is O(n·k) additions. Neighbouring windows share k − 1 days, so keep the total and adjust it.

```python
def peak_sales_window(sales, k):
    if k > len(sales):
        return None
    total = sum(sales[:k])
    best, best_day = total, 1
    for i in range(k, len(sales)):
        total += sales[i] - sales[i - k]
        if total > best:
            best, best_day = total, i - k + 2
    return (best, best_day)

print(peak_sales_window(sales, k))          # (900, 2)
print(peak_sales_window([5, 5, 5, 5], 2))   # (10, 1)
print(peak_sales_window([10, 20], 3))       # None
print(peak_sales_window(sales, k)[0] / k)   # 300.0   the best daily average
```

```trace
{
  "title": "Add the day that enters, drop the day that leaves",
  "input": { "name": "sales  (k = 3)", "items": [100, 200, 300, 400, 100, 50] },
  "code": [
    "total = sum(sales[:k])",
    "best, best_day = total, 1",
    "for i in range(k, len(sales)):",
    "    total += sales[i] - sales[i - k]",
    "    if total > best:",
    "        best, best_day = total, i - k + 2"
  ],
  "steps": [
    { "line": 1, "range": [0, 2], "vars": { "total": 600 }, "note": "Sum the first window once: 100 + 200 + 300 = 600. It covers days 1 to 3." },
    { "line": 2, "range": [0, 2], "vars": { "best": 600, "best_day": 1 }, "note": "That is the best so far, starting on day 1." },
    { "line": 4, "range": [1, 3], "ptr": { "enter": 3, "leave": 0 }, "vars": { "i": 3, "total": 900 }, "note": "Slide right. 400 enters, 100 leaves: 600 + 400 - 100 = 900. The middle days were not added again." },
    { "line": 6, "range": [1, 3], "mark": [1, 2, 3], "vars": { "best": 900, "best_day": 2 }, "note": "900 beats 600. The window starts at index 1, which is day i - k + 2 = 3 - 3 + 2 = 2." },
    { "line": 4, "range": [2, 4], "ptr": { "enter": 4, "leave": 1 }, "vars": { "i": 4, "total": 800 }, "note": "100 enters, 200 leaves: 900 + 100 - 200 = 800." },
    { "line": 5, "range": [2, 4], "mark": [1, 2, 3], "note": "800 does not beat 900. Best stays." },
    { "line": 4, "range": [3, 5], "ptr": { "enter": 5, "leave": 2 }, "vars": { "i": 5, "total": 550 }, "note": "50 enters, 300 leaves: 800 + 50 - 300 = 550." },
    { "line": 5, "range": [3, 5], "mark": [1, 2, 3], "note": "550 loses too. Answer: (900, 2), days 2–4. With all ties, like [5, 5, 5, 5], the strict > keeps the earliest day." }
  ]
}
```

**Cost:** O(n) instead of O(n·k). The guard `k > len(sales)` is what returns `None` for `[10, 20]` with k = 3.

**Say this:** "Keep a running window sum: add the day that enters, subtract the day that leaves."

**Mistake to avoid:** the leaving index. When day `i` enters, day `i - k` leaves. And `i - k + 2` is the 1-based start day — easy to get wrong, so test it.

Practice: [219 · Peak Sales Window](https://namastesql.com/coding-problem/219-peak-sales-window)

---

## 11. Prefix sum

**The question.** Total sales from day `a` to day `b`, for every query. Days are numbered from 1.

```python
sales = [20, 50, 10, 30, 60]
queries = [(2, 4), (1, 5), (3, 3)]
```

**The simple way** sums each range from scratch: O(queries × days).

```python
def range_totals_simple(sales, queries):
    answers = []
    for a, b in queries:
        answers.append(sum(sales[a - 1:b]))
    return answers

print(range_totals_simple(sales, queries))   # [90, 170, 10]
```

**The pattern** pays O(n) once. `prefix[i]` means "total of the first i days", so any range is one subtraction.

```python
def range_totals(sales, queries):
    prefix = [0]
    for s in sales:
        prefix.append(prefix[-1] + s)
    answers = []
    for a, b in queries:
        answers.append(prefix[b] - prefix[a - 1])
    return answers

print(range_totals(sales, queries))   # [90, 170, 10]
print(range_totals(sales, []))        # []
```

```trace
{
  "title": "Build the running total once, answer each query with one subtraction",
  "input": { "name": "sales", "items": [20, 50, 10, 30, 60] },
  "code": [
    "prefix = [0]",
    "for s in sales:",
    "    prefix.append(prefix[-1] + s)",
    "for a, b in queries:",
    "    answers.append(prefix[b] - prefix[a - 1])"
  ],
  "steps": [
    { "line": 1, "vars": { "prefix": "[0]" }, "note": "prefix[i] will mean 'sum of the first i days'. The leading 0 is the sum of nothing, and it removes the edge case for queries starting on day 1." },
    { "line": 3, "ptr": { "s": 0 }, "vars": { "prefix": "[0, 20]" }, "note": "0 + 20 = 20." },
    { "line": 3, "ptr": { "s": 1 }, "vars": { "prefix": "[0, 20, 70]" }, "note": "20 + 50 = 70." },
    { "line": 3, "ptr": { "s": 2 }, "vars": { "prefix": "[0, 20, 70, 80]" }, "note": "70 + 10 = 80." },
    { "line": 3, "ptr": { "s": 3 }, "vars": { "prefix": "[0, 20, 70, 80, 110]" }, "note": "80 + 30 = 110." },
    { "line": 3, "ptr": { "s": 4 }, "vars": { "prefix": "[0, 20, 70, 80, 110, 170]" }, "note": "110 + 60 = 170. prefix has one more entry than sales." },
    { "line": 5, "range": [1, 3], "mark": [1, 2, 3], "vars": { "query": "(2, 4)", "answer": 90 }, "note": "Days 2 to 4: prefix[4] - prefix[1] = 110 - 20 = 90. That is 50 + 10 + 30." },
    { "line": 5, "range": [0, 4], "mark": [0, 1, 2, 3, 4], "vars": { "query": "(1, 5)", "answer": 170 }, "note": "Days 1 to 5: prefix[5] - prefix[0] = 170 - 0 = 170. The leading zero earns its place here." },
    { "line": 5, "range": [2, 2], "mark": [2], "vars": { "query": "(3, 3)", "answer": 10 }, "note": "Day 3 alone: prefix[3] - prefix[2] = 80 - 70 = 10. Answers: [90, 170, 10]." }
  ]
}
```

**Cost:** O(n) to build, O(1) per query. `itertools.accumulate(sales, initial=0)` builds the same list.

**Follow-up: the first day the running total reaches a target.**

```python
def first_day(sales, target):
    total = 0
    for day, s in enumerate(sales, 1):
        total += s
        if total >= target:
            return day
    return -1

print(first_day(sales, 100))   # 4    (20 + 50 + 10 + 30 = 110)
print(first_day(sales, 500))   # -1   never reached
```

`enumerate(sales, 1)` starts the count at 1, so `day` is already the 1-based day number.

**Say this:** "Precompute running totals once; any range is prefix[b] minus prefix[a − 1]."

**Mistake to avoid:** mixing 1-based days with Python's 0-based slices. `sales[a - 1:b]` is the slice; `prefix[b] - prefix[a - 1]` is the same thing.

Practice: [167 · Sales Target](https://namastesql.com/coding-problem/167-sales-target)

---

## 12. Consecutive streaks

**The question.** The longest streak of consecutive days. Days can be in any order and can repeat. No days? Return 0.

```python
days = [5, 1, 2, 9, 3, 10, 2, 7]
```

**The simple way** counts upward from every day. Right answer, but a day inside a long streak gets counted over and over.

```python
def longest_streak_simple(days):
    best = 0
    for n in days:
        length = 1
        while n + length in days:
            length += 1
        best = max(best, length)
    return best

print(longest_streak_simple(days))   # 3
```

**The pattern** only starts counting where the previous day is missing. Each streak is counted exactly once.

```python
def longest_streak(days):
    day_set = set(days)
    best = 0
    for n in day_set:
        if n - 1 not in day_set:
            length = 1
            while n + length in day_set:
                length += 1
            best = max(best, length)
    return best

print(longest_streak(days))   # 3
print(longest_streak([]))     # 0
```

```trace
{
  "title": "Only count from the start of a streak",
  "input": { "name": "days", "items": [5, 1, 2, 9, 3, 10, 2, 7] },
  "code": [
    "day_set = set(days)",
    "best = 0",
    "for n in day_set:",
    "    if n - 1 not in day_set:    # n starts a streak",
    "        length = 1",
    "        while n + length in day_set:",
    "            length += 1",
    "        best = max(best, length)"
  ],
  "steps": [
    { "line": 1, "vars": { "day_set": "{1, 2, 3, 5, 7, 9, 10}", "best": 0 }, "note": "A set gives O(1) 'is this day here?' checks, and it removes the duplicate 2 for free." },
    { "line": 4, "ptr": { "n": 0 }, "skip": [0], "vars": { "n": 5 }, "note": "4 IS in the set, so 5 is the middle of a streak. Skip it — the day that starts this streak will count it." },
    { "line": 7, "ptr": { "n": 1 }, "mark": [1, 2, 4], "vars": { "n": 1, "length": 3 }, "note": "0 is missing, so 1 is a start. Count up: 2 is there, 3 is there, 4 is not. length = 3." },
    { "line": 8, "ptr": { "n": 1 }, "mark": [1, 2, 4], "vars": { "best": 3 }, "note": "best = 3." },
    { "line": 4, "ptr": { "n": 2 }, "mark": [1, 2, 4], "vars": { "n": 2 }, "note": "2 has predecessor 1. Skip." },
    { "line": 8, "ptr": { "n": 3 }, "vars": { "n": 9, "length": 2 }, "note": "8 is missing, so 9 starts a streak: 10 is there, 11 is not. length = 2, best stays 3." },
    { "line": 4, "ptr": { "n": 4 }, "mark": [1, 2, 4], "vars": { "n": 3 }, "note": "3 has predecessor 2. Skip." },
    { "line": 8, "ptr": { "n": 5 }, "vars": { "n": 10, "length": 1 }, "note": "10's predecessor 9 exists, so it is skipped too. 7 starts a streak of 1. Answer: 3, the run 1–2–3." }
  ]
}
```

**Cost:** O(n). Every day is visited by exactly one while-loop. Sorting first also works, in O(n log n).

**Follow-up: how many separate streaks are there?** A streak starts exactly where `n - 1` is missing, so count those.

```python
def count_streaks(days):
    day_set = set(days)
    return sum(1 for n in day_set if n - 1 not in day_set)

print(count_streaks(days))   # 4    (1–3, 5, 7, 9–10)
```

**Say this:** "Put the days in a set and only start counting where the previous day is missing."

**Mistake to avoid:** `n + length in days` when `days` is a list — that scan is O(n), so the "simple" version is O(n²) twice over.

Practice: [208 · Longest Consecutive Sequence](https://namastesql.com/coding-problem/208-longest-consecutive-sequence)

---

## 13. Merge intervals

**The question.** Merge overlapping bookings. Each booking is `[start, end]`, and touching ones merge too. Return the blocks sorted by start.

```python
bookings = [[9, 11], [5, 7], [12, 13], [6, 8], [10, 11]]
```

**The simple way** merges each new booking into the blocks collected so far, re-checking all of them.

```python
def merge_simple(bookings):
    blocks = []
    for start, end in bookings:
        keep = []
        for s, e in blocks:
            if s <= end and start <= e:
                start, end = min(start, s), max(end, e)
            else:
                keep.append([s, e])
        blocks = keep + [[start, end]]
    return sorted(blocks)

print(merge_simple(bookings))   # [[5, 8], [9, 11], [12, 13]]
```

**The pattern** sorts by start time first. After that, a booking can only overlap the *last* block, so one comparison is enough.

```python
def merge_bookings(bookings):
    merged = []
    for start, end in sorted(bookings):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged

print(merge_bookings(bookings))            # [[5, 8], [9, 11], [12, 13]]
print(merge_bookings([[5, 8], [8, 9]]))    # [[5, 9]]   touching counts
print(merge_bookings([]))                  # []
```

```trace
{
  "title": "Sort by start, then extend the last block or open a new one",
  "input": { "name": "sorted(bookings)", "items": ["5-7", "6-8", "9-11", "10-11", "12-13"] },
  "code": [
    "merged = []",
    "for start, end in sorted(bookings):",
    "    if merged and start <= merged[-1][1]:",
    "        merged[-1][1] = max(merged[-1][1], end)",
    "    else:",
    "        merged.append([start, end])"
  ],
  "steps": [
    { "line": 2, "vars": { "merged": "[]" }, "note": "Sorting by start is the key. After it, an overlap can only be with the LAST block — nothing earlier can reach this far." },
    { "line": 6, "ptr": { "cur": 0 }, "vars": { "start": 5, "end": 7, "merged": "[[5, 7]]" }, "note": "merged is empty, so the first booking opens the first block." },
    { "line": 4, "ptr": { "cur": 1 }, "range": [0, 1], "vars": { "start": 6, "end": 8, "merged": "[[5, 8]]" }, "note": "6 <= 7: it starts before the last block ends, so they overlap. Extend the end to max(7, 8) = 8." },
    { "line": 6, "ptr": { "cur": 2 }, "vars": { "start": 9, "end": 11, "merged": "[[5, 8], [9, 11]]" }, "note": "9 > 8: a gap. Open a new block." },
    { "line": 4, "ptr": { "cur": 3 }, "range": [2, 3], "vars": { "start": 10, "end": 11, "merged": "[[5, 8], [9, 11]]" }, "note": "10 <= 11: overlap. max(11, 11) = 11, so the block does not grow. The max matters when a short booking sits inside a longer one." },
    { "line": 6, "ptr": { "cur": 4 }, "vars": { "start": 12, "end": 13, "merged": "[[5, 8], [9, 11], [12, 13]]" }, "note": "12 > 11: a new block. Three blocks, already sorted because we sorted the input." }
  ]
}
```

**Cost:** O(n log n) for the sort, then O(n). The simple version is O(n²).

**Follow-up: how many hours are booked?** Merge first, then sum the lengths — otherwise overlapping hours get counted twice.

```python
def busy_hours(bookings):
    return sum(end - start for start, end in merge_bookings(bookings))

print(busy_hours(bookings))   # 6    (3 + 2 + 1)
```

**Say this:** "Sort by start; if the next start is ≤ the current end, extend it, otherwise open a new block."

**Mistakes to avoid:** forgetting `max` (a booking inside another would shrink the end), and storing tuples — tuples are immutable, so `merged[-1][1] = ...` fails. Use lists. Agree with the interviewer whether touching ranges like `[5, 8]` and `[8, 9]` merge (`<=`) or not (`<`).

Practice: [220 · Merge Overlapping Job Runs](https://namastesql.com/coding-problem/220-merge-overlapping-job-runs)

---

## 14. Stack · balanced brackets

**The question.** Are the brackets balanced? Every opener needs its own closer, in the right order. Brackets: `() [] {}`.

```python
s = "{[()]}"
```

**The simple way** deletes matched pairs until nothing is left.

```python
def is_balanced_simple(s):
    while "()" in s or "[]" in s or "{}" in s:
        for pair in ["()", "[]", "{}"]:
            s = s.replace(pair, "")
    return s == ""

print(is_balanced_simple(s))   # True
```

It works and it is slow: every `replace` scans the string again. A stack does it in one pass.

```python
def is_balanced(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        else:
            if not stack or stack[-1] != pairs[ch]:
                return False
            stack.pop()
    return not stack

print(is_balanced(s))         # True
print(is_balanced("([)]"))    # False
print(is_balanced("(()"))     # False
```

```trace
{
  "title": "Push openers; a closer must match the one on top",
  "input": { "name": "s", "items": ["{", "[", "(", ")", "]", "}"] },
  "code": [
    "pairs = {')': '(', ']': '[', '}': '{'}",
    "stack = []",
    "for ch in s:",
    "    if ch in '([{':",
    "        stack.append(ch)",
    "    else:",
    "        if not stack or stack[-1] != pairs[ch]:",
    "            return False",
    "        stack.pop()",
    "return not stack"
  ],
  "steps": [
    { "line": 2, "vars": { "stack": "[]" }, "note": "pairs maps each closer to the opener it needs. The stack holds openers that are still waiting to be closed." },
    { "line": 5, "ptr": { "ch": 0 }, "vars": { "ch": "'{'", "stack": "['{']" }, "note": "An opener. Push it." },
    { "line": 5, "ptr": { "ch": 1 }, "vars": { "ch": "'['", "stack": "['{', '[']" }, "note": "'[' is now on top, so it must be closed before '{'." },
    { "line": 5, "ptr": { "ch": 2 }, "vars": { "ch": "'('", "stack": "['{', '[', '(']" }, "note": "Push '('." },
    { "line": 7, "ptr": { "ch": 3 }, "mark": [2, 3], "vars": { "ch": "')'", "stack": "['{', '[', '(']" }, "note": "A closer. The stack is not empty and stack[-1] is '('. pairs[')'] is '(': they match." },
    { "line": 9, "ptr": { "ch": 3 }, "mark": [2, 3], "vars": { "stack": "['{', '[']" }, "note": "Pop it. Looking at the top before popping means a wrong closer, like '(]', returns False without losing track." },
    { "line": 9, "ptr": { "ch": 4 }, "mark": [1, 2, 3, 4], "vars": { "ch": "']'", "stack": "['{']" }, "note": "']' matches '['. Pop." },
    { "line": 9, "ptr": { "ch": 5 }, "mark": [0, 1, 2, 3, 4, 5], "vars": { "ch": "'}'", "stack": "[]" }, "note": "'}' matches '{'. Pop." },
    { "line": 10, "mark": [0, 1, 2, 3, 4, 5], "vars": { "result": true }, "note": "The stack is empty, so every opener was closed: True. '(()' would finish with '(' still on the stack, so 'not stack' is False." }
  ]
}
```

**Cost:** O(n) time, O(n) space. A Python list is a stack: `append` and `pop` at the end are O(1).

**Follow-up: the deepest nesting.**

```python
def max_depth(s):
    depth = best = 0
    for ch in s:
        if ch in "([{":
            depth += 1
            best = max(best, depth)
        else:
            depth -= 1
    return best

print(max_depth(s))   # 3
```

**Say this:** "Push openers, check the top on closers, pop; balanced means the stack ends empty."

**Mistake to avoid:** `stack.pop()` on an empty stack (input `")"`). Check `not stack` first. And skipping the final emptiness check accepts `"(("`.

Practice: [173 · Balanced Expression Checker](https://namastesql.com/coding-problem/173-balanced-expression-checker)

---

## 15. Flatten nested JSON

**The question.** Flatten a nested dict into one level. Nested keys are joined with dots.

```python
event = {
    "id": 7,
    "user": {"name": "Asha", "address": {"city": "Pune"}},
    "device": "mobile",
}
```

**The simple way** handles exactly one level of nesting. `address` stays a dict, which is not flat.

```python
flat = {}
for key, value in event.items():
    if isinstance(value, dict):
        for k, v in value.items():
            flat[key + "." + k] = v
    else:
        flat[key] = value
print(flat)
# {'id': 7, 'user.name': 'Asha', 'user.address': {'city': 'Pune'}, 'device': 'mobile'}
```

**The pattern** calls itself, carrying the path so far as a prefix. It stops when a value is not a dict, however deep that is.

```python
def flatten(d, prefix=""):
    flat = {}
    for key, value in d.items():
        name = prefix + key
        if isinstance(value, dict):
            flat.update(flatten(value, name + "."))
        else:
            flat[name] = value
    return flat

print(flatten(event))
# {'id': 7, 'user.name': 'Asha', 'user.address.city': 'Pune', 'device': 'mobile'}
```

```trace
{
  "title": "Each call handles one level and passes the path down",
  "code": [
    "def flatten(d, prefix=''):",
    "    flat = {}",
    "    for key, value in d.items():",
    "        name = prefix + key",
    "        if isinstance(value, dict):",
    "            flat.update(flatten(value, name + '.'))",
    "        else:",
    "            flat[name] = value",
    "    return flat"
  ],
  "steps": [
    { "line": 2, "vars": { "call": "flatten(event, '')", "prefix": "''", "flat": "{}" }, "note": "The top call. prefix is empty because we are at the root. Each call gets its own flat dict." },
    { "line": 8, "vars": { "key": "'id'", "name": "'id'", "flat": "{'id': 7}" }, "note": "id → 7 is not a dict. Store it under its full path, which is just 'id'." },
    { "line": 6, "vars": { "key": "'user'", "name": "'user'" }, "note": "user IS a dict. Do not store it — call flatten on it with prefix 'user.'." },
    { "line": 8, "vars": { "call": "flatten(user, 'user.')", "prefix": "'user.'", "key": "'name'", "name": "'user.name'", "flat": "{'user.name': 'Asha'}" }, "note": "Inside the second call, which starts with an empty flat of its own. 'Asha' is stored as 'user.name'." },
    { "line": 6, "vars": { "key": "'address'", "name": "'user.address'" }, "note": "address is a dict again. Recurse a third time with prefix 'user.address.'." },
    { "line": 9, "vars": { "call": "flatten(address, 'user.address.')", "prefix": "'user.address.'", "key": "'city'", "name": "'user.address.city'", "flat": "{'user.address.city': 'Pune'}" }, "note": "Deepest call: city is plain, so store it and return. This is the level the one-level loop could not reach." },
    { "line": 9, "vars": { "call": "flatten(user, 'user.')", "prefix": "'user.'", "flat": "{'user.name': 'Asha', 'user.address.city': 'Pune'}" }, "note": "Back in the second call: update merged the child's keys in. It returns both." },
    { "line": 9, "vars": { "call": "flatten(event, '')", "prefix": "''", "flat": "{'id': 7, 'user.name': 'Asha', 'user.address.city': 'Pune', 'device': 'mobile'}" }, "note": "Back at the top: merge again, then 'device' is stored as a plain value. Every leaf now has its full dotted path." }
  ]
}
```

**Cost:** O(total keys), with a call stack as deep as the nesting.

**Follow-up: read one dotted path back out.**

```python
def get_value(d, path):
    for key in path.split("."):
        if not isinstance(d, dict) or key not in d:
            return None
        d = d[key]
    return d

print(get_value(event, "user.address.city"))   # Pune
print(get_value(event, "user.phone"))          # None
```

**Say this:** "A recursive walk; pass the dotted prefix down; store a key only when the value is not a dict."

**Mistake to avoid:** a mutable default like `def flatten(d, prefix="", flat={})`. That dict is shared across calls and keeps old data.

Practice: [201 · Dynamic Path Accessor](https://namastesql.com/coding-problem/201-dynamic-path-accessor)

---

## 16. Parse log lines

**The question.** The average response time per endpoint. Skip broken lines.

```python
logs = [
    "10:15:02 GET /orders 200 120ms",
    "10:15:03 GET /users 200 40ms",
    "server restarted",
    "10:15:07 POST /orders 500 300ms",
    "10:15:09 GET /users 200 60ms",
]

times = {}
for line in logs:
    parts = line.split()
    if len(parts) != 5:
        continue
    time, method, endpoint, status, ms = parts
    times.setdefault(endpoint, []).append(int(ms[:-2]))

print(times)
# {'/orders': [120, 300], '/users': [40, 60]}

for endpoint, t in times.items():
    print(endpoint, sum(t) / len(t))
# /orders 210.0
# /users 50.0
```

```trace
{
  "title": "Split, guard, unpack, then aggregate",
  "input": { "name": "logs", "items": ["GET /orders 200 120ms", "GET /users 200 40ms", "server restarted", "POST /orders 500 300ms", "GET /users 200 60ms"] },
  "code": [
    "times = {}",
    "for line in logs:",
    "    parts = line.split()",
    "    if len(parts) != 5:",
    "        continue",
    "    time, method, endpoint, status, ms = parts",
    "    times.setdefault(endpoint, []).append(int(ms[:-2]))"
  ],
  "steps": [
    { "line": 1, "vars": { "times": "{}" }, "note": "One list of response times per endpoint. We will average them after the loop." },
    { "line": 3, "ptr": { "line": 0 }, "vars": { "parts": "['10:15:02', 'GET', '/orders', '200', '120ms']" }, "note": "split() with no argument splits on any whitespace. Five fields, so the line is usable." },
    { "line": 7, "ptr": { "line": 0 }, "mark": [0], "vars": { "endpoint": "'/orders'", "ms": "'120ms'", "times": "{'/orders': [120]}" }, "note": "Unpack into names so the rest reads clearly. ms[:-2] drops the 'ms', and int() makes it a number. setdefault returns the existing list, or creates [] the first time." },
    { "line": 7, "ptr": { "line": 1 }, "mark": [0, 1], "vars": { "endpoint": "'/users'", "times": "{'/orders': [120], '/users': [40]}" }, "note": "Same for /users: 40." },
    { "line": 5, "ptr": { "line": 2 }, "mark": [0, 1], "skip": [2], "vars": { "parts": "['server', 'restarted']" }, "note": "Only two fields. continue skips the rest of the loop body. Without this guard the unpacking would raise ValueError and kill the whole report." },
    { "line": 7, "ptr": { "line": 3 }, "mark": [0, 1, 3], "skip": [2], "vars": { "endpoint": "'/orders'", "times": "{'/orders': [120, 300], '/users': [40]}" }, "note": "Another /orders line: 300 joins the list." },
    { "line": 7, "ptr": { "line": 4 }, "mark": [0, 1, 3, 4], "skip": [2], "vars": { "times": "{'/orders': [120, 300], '/users': [40, 60]}" }, "note": "/users gets 60. Averages: 420 / 2 = 210 for /orders, 100 / 2 = 50 for /users." }
  ]
}
```

**The same loop, counting server errors instead of averaging.**

```python
errors = {}
for line in logs:
    parts = line.split()
    if len(parts) == 5 and parts[3].isdigit() and int(parts[3]) >= 500:
        errors[parts[2]] = errors.get(parts[2], 0) + 1

print(errors)   # {'/orders': 1}
```

`isdigit()` rejects a status that is not a number before `int()` can throw. This is frequency counting (pattern 1) after parsing.

**Cost:** O(total characters). For a real file, iterate `with open(path) as f: for line in f:` so the file is never fully in memory.

**Say this:** "Split each line, skip malformed rows with continue, unpack into names, then group."

**Mistake to avoid:** comparing status as a string. `"500" >= "50"` is alphabetical. Convert with `int()` first.

Practice: [221 · Server Errors Per Endpoint](https://namastesql.com/coding-problem/221-server-errors-per-endpoint)

---

## 17. Join two lists

**The question.** Attach each order's price and print the amount, `qty × price`.

```python
orders = [
    {"id": 1, "product": "pen", "qty": 3},
    {"id": 2, "product": "book", "qty": 1},
    {"id": 3, "product": "pen", "qty": 2},
]
products = [
    {"product": "book", "price": 250},
    {"product": "pen", "price": 20},
]
```

**The simple way** scans the product list for every order. That is O(orders × products) — a nested loop join.

```python
for order in orders:
    for p in products:
        if p["product"] == order["product"]:
            print(order["id"], order["qty"] * p["price"])
# 1 60
# 2 250
# 3 40
```

**The pattern** indexes the products by name once, then each order is one lookup. This is a hash join.

```python
def add_amount(orders, products):
    price = {p["product"]: p["price"] for p in products}
    result = []
    for order in orders:
        row = dict(order)
        row["amount"] = order["qty"] * price[order["product"]]
        result.append(row)
    return result

for row in add_amount(orders, products):
    print(row)
# {'id': 1, 'product': 'pen', 'qty': 3, 'amount': 60}
# {'id': 2, 'product': 'book', 'qty': 1, 'amount': 250}
# {'id': 3, 'product': 'pen', 'qty': 2, 'amount': 40}
```

```trace
{
  "title": "Index the prices once, then one lookup per order",
  "input": { "name": "orders", "items": ["#1 pen x3", "#2 book x1", "#3 pen x2"] },
  "code": [
    "price = {p['product']: p['price'] for p in products}",
    "result = []",
    "for order in orders:",
    "    row = dict(order)",
    "    row['amount'] = order['qty'] * price[order['product']]",
    "    result.append(row)"
  ],
  "steps": [
    { "line": 1, "vars": { "price": "{'book': 250, 'pen': 20}" }, "note": "One dict comprehension builds the index: product name → price. Two products, two entries, built once." },
    { "line": 2, "vars": { "result": "[]" }, "note": "result holds new rows. We never edit the original orders." },
    { "line": 4, "ptr": { "order": 0 }, "vars": { "row": "{'id': 1, 'product': 'pen', 'qty': 3}" }, "note": "dict(order) copies the order, so adding 'amount' does not change the input." },
    { "line": 6, "ptr": { "order": 0 }, "mark": [0], "vars": { "result": "[{'#1 pen', amount: 60}]" }, "note": "price['pen'] is 20. 3 × 20 = 60. One lookup, no scanning." },
    { "line": 6, "ptr": { "order": 1 }, "mark": [0, 1], "vars": { "result": "[60, 250]" }, "note": "book → 250. 1 × 250 = 250." },
    { "line": 6, "ptr": { "order": 2 }, "mark": [0, 1, 2], "vars": { "result": "[60, 250, 40]" }, "note": "pen again → 20. 2 × 20 = 40. Three lookups total, however long the product list is." }
  ]
}
```

**Cost:** O(orders + products) instead of O(orders × products).

**A missing product.** `price[order["product"]]` raises `KeyError` when the product is unknown. `.get` returns `None` instead:

```python
price = {p["product"]: p["price"] for p in products}
print(price.get("marker"))   # None
```

Use `.get` when a missing match should become `None` (a LEFT JOIN). Use plain `[]` when a missing match is a bug you want to hear about.

**Say this:** "Build a dict on the join key from one side, then probe it from the other — a hash join."

Practice: [222 · Attach Customer Names To Orders](https://namastesql.com/coding-problem/222-attach-customer-names-to-orders)

---

## 18. Chunking

**The question.** Split the ids into batches of at most 3.

```python
ids = [101, 102, 103, 104, 105, 106, 107]
size = 3
```

**The simple way** fills a batch and starts a fresh one when it is full. Remember the tail: the last batch is shorter than 3 and never triggers the `if`.

```python
chunks, batch = [], []
for x in ids:
    batch.append(x)
    if len(batch) == size:
        chunks.append(batch)
        batch = []
if batch:
    chunks.append(batch)

print(chunks)   # [[101, 102, 103], [104, 105, 106], [107]]
```

**The pattern** for a list you can slice: step the start index by `size`.

```python
def chunk(items, size):
    chunks = []
    for start in range(0, len(items), size):
        chunks.append(items[start:start + size])
    return chunks

print(chunk(ids, 3))
# [[101, 102, 103], [104, 105, 106], [107]]

print([ids[i:i + 3] for i in range(0, len(ids), 3)])
# [[101, 102, 103], [104, 105, 106], [107]]
```

```trace
{
  "title": "Step the start by size; slicing stops at the end for you",
  "input": { "name": "ids  (size = 3)", "items": [101, 102, 103, 104, 105, 106, 107] },
  "code": [
    "chunks = []",
    "for start in range(0, len(items), size):",
    "    chunks.append(items[start:start + size])"
  ],
  "steps": [
    { "line": 1, "vars": { "chunks": "[]" }, "note": "range(0, 7, 3) gives 0, 3, 6 — the first index of each batch." },
    { "line": 3, "ptr": { "start": 0 }, "range": [0, 2], "mark": [0, 1, 2], "vars": { "start": 0, "chunks": "[[101, 102, 103]]" }, "note": "items[0:3] takes indices 0, 1, 2. The end index is exclusive." },
    { "line": 3, "ptr": { "start": 3 }, "range": [3, 5], "mark": [0, 1, 2, 3, 4, 5], "vars": { "start": 3, "chunks": "[[101, 102, 103], [104, 105, 106]]" }, "note": "items[3:6]: the second batch." },
    { "line": 3, "ptr": { "start": 6 }, "range": [6, 6], "mark": [0, 1, 2, 3, 4, 5, 6], "vars": { "start": 6, "chunks": "[[101..103], [104..106], [107]]" }, "note": "items[6:9] asks past the end, and slicing just stops. No IndexError, no leftover to remember. The last batch is shorter." }
  ]
}
```

**When the input is a stream** — a file, a generator, a database cursor — there is no `len()` and no slicing. Fill, yield, reset, and flush the tail.

```python
def batches(stream, size):
    batch = []
    for x in stream:
        batch.append(x)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch

print(list(batches(iter(ids), 3)))
# [[101, 102, 103], [104, 105, 106], [107]]
```

`iter(ids)` makes a stream so the list version cannot be used. Python 3.12 has `itertools.batched(stream, 3)`, which yields tuples.

**Say this:** "range with a step of size, then slice. For streams, fill, yield, reset, and flush the remainder."

**Mistake to avoid:** forgetting `if batch: yield batch`. The last partial batch disappears.

Practice: [223 · Batch Records For Upload](https://namastesql.com/coding-problem/223-batch-records-for-upload)

---

## 19. Reshape records

**The question.** Columns to rows: one dict per record. And back again.

```python
columns = {
    "id": [1, 2, 3],
    "city": ["Delhi", "Pune", "Goa"],
}
```

**The simple way** indexes each column by hand. It breaks the moment a column is added.

```python
rows = []
for i in range(len(columns["id"])):
    rows.append({"id": columns["id"][i], "city": columns["city"][i]})

print(rows)
# [{'id': 1, 'city': 'Delhi'}, {'id': 2, 'city': 'Pune'}, {'id': 3, 'city': 'Goa'}]
```

**The pattern** lets `zip` line the columns up, for any number of columns.

```python
def to_rows(columns):
    rows = []
    for values in zip(*columns.values()):
        rows.append(dict(zip(columns, values)))
    return rows

print(to_rows(columns))
# [{'id': 1, 'city': 'Delhi'}, {'id': 2, 'city': 'Pune'}, {'id': 3, 'city': 'Goa'}]
```

```trace
{
  "title": "zip(*columns) reads one value from each column per row",
  "code": [
    "rows = []",
    "for values in zip(*columns.values()):",
    "    rows.append(dict(zip(columns, values)))"
  ],
  "steps": [
    { "line": 1, "vars": { "columns": "{'id': [1, 2, 3], 'city': ['Delhi', 'Pune', 'Goa']}", "rows": "[]" }, "note": "Column format: one list per field. Pandas and CSV exports look like this. APIs usually want one dict per record." },
    { "line": 2, "vars": { "values": "(1, 'Delhi')" }, "note": "The * spreads the column lists into separate arguments: zip([1, 2, 3], ['Delhi', 'Pune', 'Goa']). zip pairs the first items of each." },
    { "line": 3, "vars": { "rows": "[{'id': 1, 'city': 'Delhi'}]" }, "note": "Iterating a dict gives its keys, so zip(columns, values) pairs 'id' with 1 and 'city' with 'Delhi'. dict() turns the pairs into a row." },
    { "line": 2, "vars": { "values": "(2, 'Pune')" }, "note": "Second turn: the second item of each column." },
    { "line": 3, "vars": { "rows": "[{'id': 1, 'city': 'Delhi'}, {'id': 2, 'city': 'Pune'}]" }, "note": "Second row." },
    { "line": 3, "vars": { "values": "(3, 'Goa')", "rows": "[Delhi, Pune, Goa rows]" }, "note": "Third row, and zip is exhausted. Three records, and the code names no column — add a column to the dict and it appears in every row." }
  ]
}
```

**Back to columns, even when rows are missing keys.**

```python
def to_columns(rows):
    keys = dict.fromkeys(k for row in rows for k in row)
    return {k: [row.get(k) for row in rows] for k in keys}

print(to_columns([{"id": 1, "city": "Delhi"}, {"id": 2}]))
# {'id': [1, 2], 'city': ['Delhi', None]}
```

`dict.fromkeys` collects every key in first-seen order without duplicates (pattern 2). `row.get(k)` puts `None` where a row lacks the key, so every column stays the same length.

**Say this:** "zip of the column lists gives each row's values; zip those with the keys to make a dict."

**Mistake to avoid:** `zip` stops at the shortest column and silently drops data. Use `zip(..., strict=True)` (Python 3.10+) to raise instead, or `itertools.zip_longest`.

Practice: [224 · Rows To Columns](https://namastesql.com/coding-problem/224-rows-to-columns)

---

## 20. Binary search

**The question.** Find the index of `target` in a sorted list. Not there? Return −1.

```python
scores = [12, 18, 25, 31, 40, 47, 53, 60, 72]
target = 47
```

**The simple way** walks the list. O(n), and it ignores the fact that the list is sorted.

```python
def find_simple(nums, target):
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1

print(find_simple(scores, target))   # 5
```

**The pattern** compares with the middle and throws away half each time.

```python
def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

print(binary_search(scores, 47))   # 5
print(binary_search(scores, 30))   # -1
print(binary_search(scores, 12))   # 0
```

```trace
{
  "title": "Halve the search range every step",
  "input": { "name": "scores  (target = 47)", "items": [12, 18, 25, 31, 40, 47, 53, 60, 72] },
  "code": [
    "lo, hi = 0, len(nums) - 1",
    "while lo <= hi:",
    "    mid = (lo + hi) // 2",
    "    if nums[mid] == target: return mid",
    "    elif nums[mid] < target: lo = mid + 1",
    "    else: hi = mid - 1",
    "return -1"
  ],
  "steps": [
    { "line": 1, "range": [0, 8], "ptr": { "lo": 0, "hi": 8 }, "vars": { "lo": 0, "hi": 8 }, "note": "The answer, if it exists, is inside scores[lo..hi]. Right now that is all 9 scores." },
    { "line": 3, "range": [0, 8], "ptr": { "lo": 0, "mid": 4, "hi": 8 }, "vars": { "mid": 4 }, "note": "mid = (0 + 8) // 2 = 4. scores[4] = 40." },
    { "line": 5, "range": [5, 8], "ptr": { "lo": 5, "hi": 8 }, "vars": { "lo": 5 }, "note": "40 < 47. The list is sorted, so 47 cannot be at index 4 or anywhere left of it. Throw away the left half: lo = 5." },
    { "line": 3, "range": [5, 8], "ptr": { "lo": 5, "mid": 6, "hi": 8 }, "vars": { "mid": 6 }, "note": "mid = (5 + 8) // 2 = 6. scores[6] = 53." },
    { "line": 6, "range": [5, 5], "ptr": { "lo": 5, "hi": 5 }, "vars": { "hi": 5 }, "note": "53 > 47, so the answer is left of 6: hi = 5. One candidate left." },
    { "line": 4, "ptr": { "mid": 5 }, "mark": [5], "vars": { "mid": 5, "result": 5 }, "note": "mid = (5 + 5) // 2 = 5. scores[5] = 47. Found at index 5 after 3 checks. A scan would have needed 6; for a million rows, binary search needs about 20." }
  ]
}
```

**Cost:** O(log n). It only works on sorted data — say that out loud, because the interviewer is checking you noticed.

**Follow-up: the first position when the value repeats.** On a match, remember it and keep searching left.

```python
def first_position(nums, target):
    lo, hi, answer = 0, len(nums) - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            answer = mid
            hi = mid - 1
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return answer

print(first_position([1, 1, 1, 1, 2], 1))   # 0
```

The standard library does this: `bisect.bisect_left(nums, target)`.

**Say this:** "Sorted input, so compare with the middle and discard half each step. O(log n)."

**Mistakes to avoid:** `while lo < hi` with `hi = mid - 1` can skip the last candidate, and `lo = mid` instead of `mid + 1` loops forever.

Practice: [175 · Binary Search](https://namastesql.com/coding-problem/175-binary-search)

---

## What each pattern costs

| Pattern | Simple way | With the pattern | The tool |
|---|---|---|---|
| Frequency, dedupe, two sum, group by, join | O(n²) | O(n) | dict or set |
| Set operations | O(n × m) | O(n + m) | set |
| Custom sort, merge intervals | — | O(n log n) | `sorted` |
| Top-K | O(n log n) sort | O(n log k) | `heapq` |
| Second highest, two pointers, sliding window | O(n) with extra work | O(n), O(1) space | a few variables |
| Prefix sum | O(q · n) | O(n) + O(1) per query | a running list |
| Streaks | O(n²) | O(n) | a set |
| Brackets | repeated scans | O(n) | a list as a stack |
| Flatten, logs, chunking, reshape | one level, by hand | O(n), any depth | recursion, `split`, `zip` |
| Binary search | O(n) scan | O(log n) | two indices |

## How to practise

1. Read only the question, close this page, and write the function.
2. Run it on the small input from the section and compare with the printed output.
3. If it fails, replay the trace and find the first step where your variables differ.
4. Say the cost of both versions out loud, and the "Say this" line.
5. Two days later, redo the ones you got wrong. Then solve the linked practice problem without notes.
