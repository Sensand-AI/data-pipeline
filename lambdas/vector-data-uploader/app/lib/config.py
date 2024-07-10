import os
from pathlib import Path

class Config:
    TMP_DIR = Path('/tmp')
    UPLOAD_BUCKET = os.environ.get('VECTOR_DATA_UPLOADER_S3_BUCKET')
    DB_SECRET_NAME = os.environ.get("VECTOR_DATA_UPLOADER_DB_CREDENTIALS_SECRET_NAME", "")
