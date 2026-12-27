# RAG, vision, and contracts

Three apps, one shape. A route receives a question or a file. A module beside the route does the slow work. The route returns JSON. Learn the shape. Do not copy the secrets.

## RAG — retrieve, then answer

`rag/app/routes/query.py` does four steps:

1. Turn the question into a vector with an embeddings model.
2. Ask Qdrant (`localhost:6333`, collection `sample_collection`) for nearby chunks.
3. Build a system prompt that contains those chunks and the page number on each chunk.
4. Call a chat model with that prompt and return `{"question", "answer"}`.

```flow
POST /query | The question arrives
Embed | The question becomes a vector
Qdrant | Nearest chunks come back with page numbers
Prompt | The chunks are pasted into the system message
Chat model | Answers only from that context
JSON | question and answer go back to the client
```

The rule in the prompt is the product: if the chunks do not contain the answer, say “I don’t know,” and cite the page when they do. Without that sentence the model will invent a page.

The client and the embeddings object in this file are constructed with a key written in the source. That key is a live credential in a file you might commit. The fix is `os.environ`, a `.env` that git ignores, and a new key from the provider so the old one stops working. This note does not repeat the key. If it has been pushed anywhere, rotate it before you do anything else with that account.

`question: str` on a POST function is also worth a look. A bare `str` parameter is read as a query parameter, not a JSON body. The call that works is `/query/?question=...`, not a JSON object, unless you wrap the question in a Pydantic model. Wrapping it is the clearer API.

## Netra — a file in, a diagnosis out

`netra-vision` loads environment variables with `load_dotenv()` before the router is imported, then mounts `routes/analyse.py`. The index lists the contract:

| Call | Job |
| --- | --- |
| `POST /analyse` | One plant photo |
| `POST /analyse/batch` | Several photos |
| `GET /analyses` | What has already been diagnosed |
| `GET /analyses/{analysis_id}` | One stored diagnosis |

The route owns HTTP. `app/services/vision.py` owns the model call. `app/services/image.py` owns the file. That is the same split as Yatra’s `services/` folder. When the model call fails, the route should turn that into a status code. The service should raise, not build a `JSONResponse`.

```flow
POST /analyse | Multipart file upload
Save the image | A generated id, not the original filename
Vision service | Reads the image and calls the model
Store the result | So GET /analyses can list it
JSON | Diagnosis and treatment
```

Using the client’s filename as the path is how one upload overwrites another, or escapes the upload directory. The stored names in this project are generated ids. Keep that.

## Vakeel — two steps, on purpose

Uploading a contract and analysing it are different routes.

| Call | Job |
| --- | --- |
| `POST /contracts/upload` | Store the PDF or text |
| `GET /contracts/` | List what was stored |
| `POST /analysis/analyse/{contract_id}` | Run the model on one stored contract |
| `GET /analysis/contract/{contract_id}` | Every analysis of that contract |

```flow
Upload | Parse the file and store the text with an id
Later, analyse | Load that id, build a prompt, call the model
Store the analysis | A contract can be analysed more than once
Read it back | GET by analysis id or by contract id
```

Split this way, a failed model call does not lose the upload, and you can re-run analysis without asking the user for the file again. `init_db()` runs on startup, same idea as Rangmanch’s `create_tables()`.

## One sentence for all three

“The route checks HTTP. The service talks to the model or the vector database. The secret is in the environment. The result is stored when the user will ask for it again.”
