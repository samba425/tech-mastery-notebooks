# Authentication

Two patterns cover almost every interview question. An API key in a header is a shared secret for service-to-service calls. A JWT is how a user logs in once and proves it on later calls. Both are dependencies. Neither one is written inside the route.

## 1. An API key

```python
import os
from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI()

def verified(x_api_key: str = Header()):
    expected = os.environ["API_KEY"]
    if x_api_key != expected:
        raise HTTPException(status_code=401, detail="Bad API key")
    return x_api_key

@app.post("/items")
def create_item(_: str = Depends(verified)):
    return {"created": True}
```

| Request | Status | Why |
| --- | --- | --- |
| No `x-api-key` header | 422 | A required header is part of the shape |
| Header present, wrong value | 401 | The shape was fine and the secret is wrong |
| Header matches `API_KEY` | 200 | `create_item` runs |

The key comes from the environment. A string literal in `auth.py` is a secret in git. Rotate any key that has been committed.

`_` as the parameter name means the route needs the check and does not use the value.

## 2. Login returns a token, later calls send it back

`pip install pyjwt` gives you `jwt.encode` and `jwt.decode`.

```python
import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel

app = FastAPI()
oauth2 = OAuth2PasswordBearer(tokenUrl="token")
USERS = {"siva": "correct-horse"}          # a real app stores a hash, not the password

def create_token(username: str) -> str:
    payload = {
        "sub": username,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=30),
    }
    return jwt.encode(payload, os.environ["SECRET_KEY"], algorithm="HS256")

@app.post("/token")
def login(form: OAuth2PasswordRequestForm = Depends()):
    if USERS.get(form.username) != form.password:
        raise HTTPException(status_code=401, detail="Bad credentials")
    return {"access_token": create_token(form.username), "token_type": "bearer"}

def current_user(token: str = Depends(oauth2)) -> str:
    try:
        payload = jwt.decode(token, os.environ["SECRET_KEY"], algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    return payload["sub"]

class Me(BaseModel):
    username: str

@app.get("/me", response_model=Me)
def me(username: str = Depends(current_user)):
    return {"username": username}
```

Login is form fields, not JSON. `OAuth2PasswordRequestForm` reads `username` and `password` from a form body, which is what the **Authorize** button in `/docs` sends.

The client then sends `Authorization: Bearer <token>`. `OAuth2PasswordBearer` pulls that token out. A missing token is **401** here, not 422, because this helper treats a missing credential as an auth failure.

```flow
POST /token | Check the password. Return a JWT whose sub is the username and whose exp is 30 minutes out
Later request | The client sends Authorization: Bearer and the token
OAuth2PasswordBearer | Reads the token or raises 401
jwt.decode | Checks the signature and the expiry. A bad token raises 401
Route | Receives the username and never sees the token
```

`algorithms=["HS256"]` is a list on purpose. Decoding with "whatever algorithm is in the token" lets a caller switch the algorithm. You name the one you sign with.

## 3. Store a hash, and separate 401 from 403

```python
import hashlib
import hmac
import os

def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return salt.hex() + ":" + digest.hex()

def password_ok(password: str, stored: str) -> bool:
    salt_hex, digest_hex = stored.split(":")
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1, dklen=32)
    return hmac.compare_digest(digest.hex(), digest_hex)
```

`compare_digest` does not return early, so the time it takes does not reveal how much of the hash matched.

| Situation | Code |
| --- | --- |
| No token, bad token, bad password | 401. The client should sign in again |
| Good token, and the row belongs to someone else | 403. Signing in again will not help |
| Good token, and the row is not there | 404 |

Check that the row exists before you check ownership only if you are willing to tell strangers which ids exist. Many APIs return 404 for both "missing" and "not yours" so they do not leak that.

## 4. What a token is not

A JWT is signed, not encrypted. Anyone who has the token can read `sub` and `exp`. Do not put the password or a secret in the payload. The signature only proves that your server created it and that nobody has edited it.

The server does not store the access token. Logging out of a pure JWT means waiting for `exp`, unless you keep a denylist. That is why access tokens are short, often 15 to 30 minutes, and a refresh token (stored, revocable) gets a new one.

## Say this

"Login checks the password hash and returns a signed JWT. Later requests send it as a bearer token. A dependency decodes it and raises 401 on a bad signature or a past exp. 403 is a different failure: we know who they are, and this row is not theirs. The secret and the password hash never go in the token or in git."

## Mistake to avoid

Comparing the API key or the password with `==` after you have pulled a stored secret into a string that an attacker controls, and also logging that header. Use `compare_digest` for secrets, and never log `Authorization`.
