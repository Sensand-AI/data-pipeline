import sys
import logging
import boto3
import os
from app.lib.config import Config

client = boto3.client('s3')
resource = boto3.resource('s3')

logging.basicConfig(stream=sys.stdout, level=logging.INFO)
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

def download_from_prefix(prefix: str, bucket = Config.UPLOAD_BUCKET):
    if not prefix.endswith('/'):
        prefix = f"{prefix}/"

    local = Config.TMP_DIR / prefix
    if not os.path.exists(local):
        os.makedirs(local)

    logger.info(f"Downloading files from {bucket}/{prefix} to {local}")

    paginator = client.get_paginator('list_objects_v2')
    for result in paginator.paginate(Bucket=bucket, Delimiter='/', Prefix=prefix):
        for file in result.get('Contents', []):
            file_name = file.get('Key').split('/')[-1]
            dest_pathname = os.path.join(local, file_name)
            if not file.get('Key', '').endswith('/'):
                logger.info(f"Downloading {file.get('Key')} to {dest_pathname}")
                resource.meta.client.download_file(bucket, file.get('Key'), dest_pathname)

    return local
