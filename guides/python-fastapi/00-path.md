# Start here

This course is how you learn the Python that FastAPI is made of, then every app in `fastapi/fastapi/`. It is not a substitute for years of projects, and it does not include NumPy or Pandas. Those stay in Python Complete Guide. If you can do the exercise at the end of each lesson without looking, you can build and explain an API.

Two pictures show up in the lessons. A **3D stack** is the layers of one request: drag it, and the caption names the layer you selected. A **flow** is the same story as a list that plays in order. Redraw either one on paper before you open the code.

## Study in this order

1. Values, lists and dicts, then functions and errors. Three Python lessons, each with something you run.
2. One request, end to end. The 3D stack is on that page.
3. The project ladder below. Read the lesson, run the folder, send one call that works and one that fails.
4. Build and test. `TestClient` and how you run Uvicorn without putting a key in the file.
5. The interview page, out loud.

## The ladder

| Order | Folder | What you can explain after it |
| --- | --- | --- |
| 1 | `fastapi-foundation` | `FastAPI()`, one GET route, `uvicorn` with reload |
| 2 | `01-chaimenu` | Path vs query, `response_model`, a 404 |
| 3 | `02-pincode-lookup` | A POST body, and your own exception types |
| 4 | `03-rangmanch-review` | App startup, a database, a router |
| 5 | `04-dabbe-wala` | Filters, paging, and a route that was never registered |
| 6 | `05-kitab-exchange` | `Depends`, an API key, which routes stay public |
| 7 | `yatra-app` | `asyncio.gather` and a streamed response |
| 8 | `rag`, `netra-vision`, `vaken-contract-api` | A service behind a route, and where a secret must not live |

The same apps also sit under `fastapi/Project Code Files/`. Study the copies in `fastapi/fastapi/`. They are the ones these notes follow.

## How to study one app

1. Read the lesson until the flow makes sense with the book closed.
2. Open `main.py`. Name every line: app, route, dependency, or response model.
3. Run it and hit `/docs`. Send one request that succeeds and one that fails.
4. Say the failure out loud: status code, who raised it, who turned it into JSON.

```flow
Read the lesson | Know the path before you open the file
Open main.py | Find the app, the routers, and the models
Run uvicorn | The process that actually listens
Open /docs | FastAPI built this from your type hints
Send one good call | Watch the happy path
Send one bad call | Watch the status code and the error body
```

## What “I know this” means

You can take a blank page and draw a request from the browser to the JSON, naming the file that owns each step. You can also name one bug in pincode lookup, one bug in Dabbawala, and one bug in the RAG app. Those three are in the later lessons. They are the kind of thing an interviewer asks after you say “I built a FastAPI service.”
