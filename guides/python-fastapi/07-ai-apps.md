# RAG, vision, and contracts

Three apps, one shape. A route receives a question or a file. A module beside the route does the slow work. The route returns JSON. The secret stays out of the file. Folders: `fastapi/fastapi/rag`, `fastapi/fastapi/netra-vision`, `fastapi/fastapi/vaken-contract-api`.

## RAG — retrieve, then answer

`POST /query/` does four steps:

1. Turn the question into a vector with an embeddings model.
2. Ask Qdrant, at `localhost:6333`, collection `sample_collection`, for nearby chunks.
3. Build a system prompt that pastes those chunks in, with the page number on each chunk.
4. Call a chat model and return `{"question", "answer"}`.

```flow
POST /query | The question arrives
Embed | The question becomes a vector
Qdrant | Nearest chunks come back with page numbers
Prompt | The chunks are pasted into the system message
Chat model | Answers from that context
JSON | question and answer go back
```

The rule in the prompt is the product. If the chunks do not contain the answer, say “I don’t know,” and cite the page when they do. Without that sentence the model invents a page number that sounds confident.

```layers
Route | HTTP only. It should not own the key.
Embeddings | Question text becomes a vector
Vector database | Similarity, not a SQL WHERE on words
Prompt | Retrieved text is the only source the model may use
Chat | Writes the answer
Stored key | The bug. Read it from the environment and rotate it.
```

Two problems in `rag/app/routes/query.py` matter more than the model name.

The client and the embeddings object are constructed with a key written in the source. That is a live credential in a file you might commit. Move it to `os.environ`, keep `.env` out of git, and issue a new key at the provider so the old one stops working. This note does not repeat the key. If the file was ever pushed or shared, rotate the key before you do anything else with that account.

`question: str` on that POST function is a query parameter, not a JSON body. The call that matches the code is `/query/?question=...`. A JSON object needs a model:

```python
class Question(BaseModel):
    question: str

@router.post("/")
async def query(body: Question):
    question = body.question
```

Until you wrap it, sending JSON and omitting the query string does not fill `question`.

## Netra — a file in, a diagnosis out

`netra-vision` calls `load_dotenv()` before importing the router, then mounts `routes/analyse.py`. The service files own the model and the image bytes. The route owns HTTP.

| Call | What you send | What you get |
| --- | --- | --- |
| `POST /analyse/` | One image, multipart | Diagnosis for that file |
| `POST /analyse/batch` | Several images | A list of results |
| `GET /analyses` | nothing | What has already been diagnosed, if that route is mounted |
| `GET /analyses/{id}` | the id | One stored diagnosis |

`process_single_image` is the function to be able to narrate:

```python
content = await file.read()
validation = validate_image(content, file.content_type)
if not validation["is_valid"]:
    raise HTTPException(status_code=400, detail=validation["message"])
processed = resize_image_if_needed(content)
ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
unique_name = f"{uuid.uuid4().hex}.{ext}"
path = save_image(processed, "uploads", unique_name)
result = await vision_analyse_image(path, file.content_type)
```

```flow
POST /analyse | Multipart file
Read bytes | Do not trust the filename yet
validate_image | 400 if it is not an image you accept
Resize | Bound the work you send to the model
uuid filename | The path on disk is not the client's name
Vision service | The model call lives outside the route
JSON | filename, result, content type
```

Using the client’s filename as the path is how one upload overwrites another, or leaves the upload directory. The stored name is a uuid. The original filename is only echoed in the JSON.

A non-image `content_type` is 400 before `process_single_image`. Validation inside `validate_image` is a second gate, on the bytes. Check the header, then check the content. Clients lie about `Content-Type`.

`load_dotenv()` must run before the code that reads the key. Importing the vision module first, and loading the env after, means the key is already missing. Order at startup matters.

## Vakeel — upload and analyse are different requests

| Call | Job |
| --- | --- |
| `POST /contracts/upload` | Store a PDF or text file and the extracted text |
| `GET /contracts/` | List what was stored |
| `GET /contracts/{id}` | One stored contract |
| `POST /analysis/analyse/{contract_id}` | Run the model on text you already stored |
| `GET /analysis/{analysis_id}` | One analysis |
| `GET /analysis/contract/{contract_id}` | Every analysis of that contract |

```python
ext = os.path.splitext(file.filename)[1].lower()
if ext not in ALLOWED_EXTENSIONS:
    raise HTTPException(status_code=400, detail="File type not allowed")
content = await file.read()
if len(content) / (1024 * 1024) > MAX_FILE_SIZE_MB:
    raise HTTPException(status_code=400, detail="File size exceeds the maximum limit of 10 MB")
```

Extension and size are both 400. They are rules about this product, checked after the file has arrived. A missing file field is 422, because the declaration `File(...)` was not satisfied.

The saved name is `uuid` plus the extension. `original_name` keeps what the user called it. The database row stores the extracted text, page count, and word count, so analysis does not need the file again.

```layers
Upload | Check extension and size, parse text, insert a row
Return the id | The file is safe even if the model is down
Later, analyse | Load that id, build a prompt, call the model
Store the analysis | A contract can be analysed more than once
Read it back | By analysis id, or list by contract id
```

```flow
POST /contracts/upload | PDF or txt
Reject early | Wrong extension or over the size cap
extract_text | Pages and words come from the parser, not the model
insert_one | The text is stored under an id
POST /analysis/analyse/{id} | A second request, so a model failure does not lose the upload
JSON | The analysis, which you can fetch again
```

Splitting upload from analysis means a failed model call does not lose the document, and you can re-run analysis without asking for the file again. `init_db()` on startup is the same idea as `create_tables()`.

## One sentence for all three

The route checks HTTP. The service talks to the model or the vector database. The secret is in the environment. The result is stored when the user will ask for it again. The filename on disk is one you generated.

## Practice

1. Point at the line in the RAG route that reads `question` and say whether a JSON body fills it.
2. Say where the RAG key should live, and what you do if the current key has already been shared. Do not paste the key into a note or a chat.
3. Walk `process_single_image` from `file.read()` to the uuid path without looking.
4. Name two different 400s on contract upload, and the 422 that happens when the file field is missing.
5. Explain why analysis is not inside the upload function.
