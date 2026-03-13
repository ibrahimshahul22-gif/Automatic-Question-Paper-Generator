import httpx
from app.core.config import SUPABASE_URL, SUPABASE_KEY

HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation",
}

REST_URL = f"{SUPABASE_URL}/rest/v1"
AUTH_URL = f"{SUPABASE_URL}/auth/v1"
STORAGE_URL = f"{SUPABASE_URL}/storage/v1"


# ──────────────────── AUTH HELPERS ────────────────────

def sign_up_user(email: str, password: str):
    """Register a new user via Supabase Auth."""
    resp = httpx.post(
        f"{AUTH_URL}/signup",
        headers={"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
        json={"email": email, "password": password},
    )
    return resp.json()


def sign_in_user(email: str, password: str):
    """Sign in a user via Supabase Auth and return access token."""
    resp = httpx.post(
        f"{AUTH_URL}/token?grant_type=password",
        headers={"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
        json={"email": email, "password": password},
    )
    return resp.json()


# ──────────────────── TABLE HELPERS ────────────────────

def fetch_all(table: str, params: dict = None):
    """SELECT * from a table, optionally filtered via query params."""
    resp = httpx.get(f"{REST_URL}/{table}", headers=HEADERS, params=params or {})
    return resp.json()


def insert_row(table: str, data: dict):
    """INSERT a single row and return the inserted record."""
    resp = httpx.post(f"{REST_URL}/{table}", headers=HEADERS, json=data)
    return resp.json()


def insert_rows(table: str, data: list):
    """INSERT multiple rows."""
    resp = httpx.post(f"{REST_URL}/{table}", headers=HEADERS, json=data)
    return resp.json()


def delete_row(table: str, column: str, value: str):
    """DELETE rows where column=value."""
    resp = httpx.delete(
        f"{REST_URL}/{table}",
        headers=HEADERS,
        params={column: f"eq.{value}"},
    )
    return resp.status_code


def update_row(table: str, column: str, value: str, data: dict):
    """UPDATE rows where column=value."""
    resp = httpx.patch(
        f"{REST_URL}/{table}",
        headers=HEADERS,
        params={column: f"eq.{value}"},
        json=data,
    )
    return resp.json()


# ──────────────────── STORAGE HELPERS ────────────────────

def upload_file_to_storage(bucket: str, file_path: str, file_bytes: bytes, content_type: str):
    """Upload a file to Supabase Storage."""
    upload_headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": content_type,
    }
    resp = httpx.post(
        f"{STORAGE_URL}/object/{bucket}/{file_path}",
        headers=upload_headers,
        content=file_bytes,
    )
    return resp.json()


def get_public_url(bucket: str, file_path: str):
    """Return the public URL for a file in Supabase Storage."""
    return f"{STORAGE_URL}/object/public/{bucket}/{file_path}"
