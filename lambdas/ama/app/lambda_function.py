import datetime
import json
import logging
import os
import sys
from typing import Any, Dict
from ddtrace import tracer
import psycopg2


class DateTimeEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, (datetime.date, datetime.datetime)):
            return obj.isoformat()
        return super(DateTimeEncoder, self).default(obj)
    

# from datadog_lambda.metric import lambda_metric

# initialize(statsd_host=os.environ.get('DATADOG_HOST'))

AWS_LAMBDA_FUNCTION_NAME = 'ama'

# Database singleton
db = None

def close_db():
    global db
    if db is not None:
        db.close()
    sys.exit(0)

def init_db():
    global db
    if db is None:
        db = psycopg2.connect(
            dbname=os.environ.get("POSTGRES_DB"),
            user=os.environ.get("POSTGRES_USER"),
            password=os.environ.get("POSTGRES_PASSWORD"),
            host=os.environ.get("POSTGRES_HOST"),
            port=os.environ.get("POSTGRES_PORT")
        )

# Configure logging level (DEBUG, INFO, WARNING, ERROR, CRITICAL)
logging.basicConfig(stream=sys.stdout, level=logging.INFO)
logger = logging.getLogger(__name__)
@tracer.wrap(name='lambda_handler')
def lambda_handler(event, _):
    if 'body' in event:
        event = json.loads(event['body'])

    init_db()

    try:
        cursor = db.cursor()
        cursor.execute("""
            SELECT
                DATE_TRUNC('hour', ts) as hour_beginning, 
                AVG((reading->'readingList'->1->'value')::float) as avg_temperature_value,
                AVG((reading->'readingList'->2->'value')::float) as avg_humidity_value
            FROM
                partman.device_data
            WHERE
                ts >= %
                AND ts <  current_timestamp
            GROUP BY
                DATE_TRUNC('hour', ts)
            ORDER BY
                DATE_TRUNC('hour', ts);
        """)

        rows = cursor.fetchall()

        column_names = [desc[0] for desc in cursor.description]
        json_data = [dict(zip(column_names, row)) for row in rows]

        return {
            'statusCode': 200, 
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.loads(json.dumps({'rows': json_data}, cls=DateTimeEncoder).replace('\\"', '"'))
        }

    except (Exception, psycopg2.Error) as error:
        logger.error("Error while connecting to PostgreSQL", error)
        return {
            'statusCode': 500, 
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': error.message})
        }
    
        
        
