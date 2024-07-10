import os
from pathlib import Path

class Config:
    TMP_DIR = Path('/tmp')
    DB_SECRET_NAME = os.environ.get("VECTOR_DATA_UPLOADER_DB_CREDENTIALS_SECRET_NAME", "")
