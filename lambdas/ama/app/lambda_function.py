import json
import logging
import os
import signal
import sys
from ddtrace import tracer
import psycopg2
import json
from jsonschema import validate, ValidationError, FormatChecker

from app.lib.queries import load_queries, QUERIES
from app.lib.encoder import DateTimeEncoder
    
# from datadog_lambda.metric import lambda_metric
DB = None

def close_db():    
    global DB
    if DB is not None:
        print('gracefully disconnecting db')
        DB.close()
    sys.exit(0)
signal.signal(signal.SIGINT, lambda: close_db(DB))

def init_db():
    global DB
    if DB is None:
        DB = psycopg2.connect(
            dbname=os.environ.get("POSTGRES_DB"),
            user=os.environ.get("POSTGRES_USER"),
            password=os.environ.get("POSTGRES_PASSWORD"),
            host=os.environ.get("POSTGRES_HOST"),
            port=os.environ.get("POSTGRES_PORT")
        )

AWS_LAMBDA_FUNCTION_NAME = 'ama'

# Configure logging level (DEBUG, INFO, WARNING, ERROR, CRITICAL)
logging.basicConfig(stream=sys.stdout, level=logging.INFO)
logger = logging.getLogger(__name__)
@tracer.wrap(name='lambda_handler')
def lambda_handler(event, _):
    global DB
    if 'body' in event:
        event = json.loads(event['body'])

    load_queries()
    init_db()

    # Check for query name
    input_query = event.get('query')
    if input_query is None:
        return {
            'statusCode': 400,
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': f"Missing required parameter 'query'"})
        }
    
    # Check for parameters
    input_parameters = event.get('parameters')
    if input_parameters is None:
        return {
            'statusCode': 400,
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': f"Missing required parameter 'parameters'"})
        }

    q = QUERIES.get(input_query)
    if q is None:
        return {
            'statusCode': 400,
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': f"Query {input_query} not found"})
        }
    print(input_query, input_parameters, q)
    
    # Validate parameters against schema
    try:
        validate(instance=input_parameters, schema=q.get('schema'), format_checker=FormatChecker())
    except ValidationError as e:
        return {
            'statusCode': 400, 
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': e.message})
        }

    try:
        cursor = DB.cursor()
        cursor.execute(q.get('script'), event.get('parameters', []))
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

    except psycopg2.Error as error:
        logger.error(error)
        return {
            'statusCode': 500, 
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': error.message})
        }
    except Exception as error:
        logger.error(error)
        return {
            'statusCode': 500, 
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': True})
        }
