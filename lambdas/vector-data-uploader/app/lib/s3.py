from pathlib import Path
import sys
import logging
import boto3
import os
import requests
from urllib.parse import urlparse

from uuid import uuid4

from app.lib.config import Config

client = boto3.client('s3')
resource = boto3.resource('s3')

logging.basicConfig(stream=sys.stdout, level=logging.INFO)
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

def download_file_urls(file_urls: list[str]):
    unique_id = f"{uuid4()}"
    local_path = Config.TMP_DIR / f"{unique_id}/"

    if not os.path.exists(local_path):
        os.makedirs(local_path)

    for url in file_urls:
        logger.info(f"Downloading file from {url}")
        download_from_presigned_url(url, local_path, unique_id)

    return local_path

def download_from_presigned_url(url: str, path: Path, filename: str):
    # Send a GET request to the presigned URL
    response = requests.get(url, stream=True)

    # Check if the request was successful
    if response.status_code == 200:
        o = urlparse(url)
        print(response.headers)
        extension = o.path.split('/')[-1].split('.')[-1]
        file_full_path= f"{path}/{filename}.{extension}"

        # Write the content to a local file
        with open(file_full_path, 'wb') as f:
            f.write(response.content)

        logger.info(f"File downloaded successfully: {file_full_path}")
    else:
        logger.error(f"Failed to download file from {url}. Status code: {response.status_code}")

