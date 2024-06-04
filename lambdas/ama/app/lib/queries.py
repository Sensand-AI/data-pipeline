import glob
import json
import os
import re

# Stores the queries and schemas in a global
# { schema: <jsonschema>, script: <sql> }
QUERIES = dict()

def read_sql_file(file_path):
    with open(file_path, 'r') as file:
        return file.read()

def load_queries():
  if len(QUERIES) != 0:
      return

  for file_path in glob.glob(f"./app/queries/*.sql"):
      print(file_path)
      # Extract file name without extension as key
      file_name = os.path.splitext(os.path.basename(file_path))[0]
      
      # Read SQL query from the file
      raw_query_file = read_sql_file(file_path)
      
      # Extract JSON comment
      json_comment_match = re.search(r"/\*(.*?)\*/", raw_query_file, re.DOTALL)
      if json_comment_match:
          json_comment = json_comment_match.group(1).strip()
          schema = json.loads(json_comment)
          QUERIES[file_name] = {
              'schema': schema,
              'script': re.sub(r"/\*(.*?)\*/", "", raw_query_file, flags=re.DOTALL)
          }
      else:
          raise ValueError(f"No JSON schema found in the SQL file: {file_path}")