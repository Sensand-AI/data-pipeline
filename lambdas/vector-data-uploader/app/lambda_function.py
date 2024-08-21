import logging
import os
import botocore
import signal
import json
import sys
from aws_secretsmanager_caching import SecretCache, SecretCacheConfig 
from sqlalchemy import create_engine
from pydantic import ValidationError
import boto3

from app.events.eventbridge import EventBridgeEvent
from app.events.events import GeospatialDataInjectedDetail
from app.lib.exceptions import InvalidCRSException
from app.lib.geopandas import find_shapefile, get_gdf, write_to_postgis
from app.lib.s3 import download_file_urls
from app.lib.config import Config
from app.lib.utils import delete_directory

from ddtrace import tracer

aws_default_region = os.getenv("AWS_DEFAULT_REGION")
AWS_LAMBDA_FUNCTION_NAME = "vector-data-uploader"

logging.basicConfig(stream=sys.stdout, level=logging.INFO)
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

is_dev = os.environ.get("IS_DEV", "False") == "True"

ENGINE = None

def close_db():
    global ENGINE
    if ENGINE is not None:
        logger.info('gracefully disconnecting db')
        ENGINE.dispose()
    sys.exit(0)

signal.signal(signal.SIGINT, lambda: close_db(ENGINE))

client = botocore.session.get_session().create_client('secretsmanager')
cache_config = SecretCacheConfig()
cache = SecretCache(config = cache_config, client = client)

def init_db():
    global ENGINE

    if is_dev:
        dbname=os.environ.get("POSTGRES_DB", "")
        user=os.environ.get("POSTGRES_USER", "")
        password=os.environ.get("POSTGRES_PASSWORD", "")
        host=os.environ.get("POSTGRES_HOST", "")
        port=os.environ.get("POSTGRES_PORT", "")
    else:
        secret = cache.get_secret_string(Config.DB_SECRET_NAME)
        logger.info(f"Loaded secret {Config.DB_SECRET_NAME}")
        secret_dict = json.loads(secret)

        dbname=secret_dict.get('dbname')
        user=secret_dict.get('username')
        password=secret_dict.get('password')
        host=os.environ.get("VECTOR_DATA_UPLOADER_DB_PROXY_ENDPOINT", "")
        port=secret_dict.get('port', 5432)


    if ENGINE is None:
        logger.info(f"Connecting to db {dbname} as {user} on {host}:{port}")
        ENGINE = create_engine(f"postgresql://{user}:{password}@{host}:{port}/{dbname}")


def send_event(event: GeospatialDataInjectedDetail) -> None:
    """
    Sends an event to EventBridge.

    Parameters:
    - event (GeospatialDataInjectedDetail): The event to send.
    """
    logger.info('Sending event to EventBridge', extra=dict(data={'event': event.model_dump()}))

    client = boto3.client('events', region_name=aws_default_region)
    response = client.put_events(
        Entries=[
            {
                'Source': 'vector-data-processing',
                'DetailType': 'api.vector-data-processing.geospatialDataInjested',
                'Detail': event.model_dump_json(),
            }
        ]
    )

    logger.info('Event sent to EventBridge', extra=dict(data={'response': response}))

@tracer.wrap(name='lambda_handler')
def lambda_handler(event_raw, _):
    """
    Handles a Lambda event.

    This function is the entry point for AWS Lambda. It is called
    whenever the Lambda function is triggered.

    Args:
        event (dict): AWS Lambda uses this parameter to pass in event data to the handler.
        _ (LambdaContext): AWS Lambda uses this to provide runtime information to the handler.

    Returns:
        dict: The output of the Lambda function. Must be JSON serializable.
    """

    try:
        event = EventBridgeEvent(**event_raw)
    except ValidationError as e:
        print(e.errors())
        logger.error("Payload: invalid event", extra=dict(data={"event": event_raw, "error": e.errors()}))
        return {"statusCode": 400, "body": json.dumps({"message": "Invalid event"})}

    try:
        init_db()
        download_directory = download_file_urls(event.detail.file_urls)
        shapefile = find_shapefile(download_directory)
        if shapefile is None:
            logger.error("Shapefile: not found", extra=dict(data={"directory": download_directory}))
            delete_directory(download_directory)
            return {"statusCode": 404, "body": json.dumps({"message": "Shapefile not found"})}

        gdf = get_gdf(shapefile)
        logger.info("GeoDataFrame: created", extra=dict(data={"gdf": gdf.head()}))
        write_to_postgis(gdf, event.detail, ENGINE)
        logger.info("GeoDataFrame: written to DB")
        delete_directory(download_directory)
        if not is_dev:
            send_event(GeospatialDataInjectedDetail(
                workspace_id=event.detail.workspace_id,
                property_id=event.detail.property_id,
                geospatial_dataset_id=event.detail.geospatial_dataset_id
            ))

        return {"statusCode": 200, "body": json.dumps({"message": "Success"})}
    except InvalidCRSException as e:
        logger.error(f"InvalidCRSException: {e}")

        return {"statusCode": 400, "body": json.dumps({"message": "CRS is missing from the shapefile"})}
