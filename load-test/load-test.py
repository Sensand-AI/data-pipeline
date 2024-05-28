import psycopg2
import psycopg2.extras
import os
import threading
import uuid
import json
import random

psycopg2.extras.register_uuid()

# Function to generate random data
def generate_data():
    workspace_id = uuid.uuid4()
    property_id = uuid.uuid4()
    device_id = f"device_{random.randint(1, 1000)}"
    ts = "NOW()"  # Use PostgreSQL's NOW() function for timestamp
    reading = json.dumps({"value": random.randint(1, 100)})  # Random JSON data
    return workspace_id, property_id, device_id, ts, reading

# Function to perform inserts
def insert_data(thread_id):
    conn = psycopg2.connect(
        dbname=os.environ.get("POSTGRES_DB"),
        user=os.environ.get("POSTGRES_USER"),
        password=os.environ.get("POSTGRES_PASSWORD"),
        host=os.environ.get("POSTGRES_HOST"),
        port=os.environ.get("POSTGRES_PORT")
    )
    cur = conn.cursor()
    
    for _ in range(1000):  # Adjust the number of inserts as per your requirement
        workspace_id, property_id, device_id, ts, reading = generate_data()
        cur.execute("INSERT INTO partman.device_data (workspace_id, property_id, device_id, ts, reading) VALUES (%s, %s, %s, %s, %s)",
                    (workspace_id, property_id, device_id, ts, reading))
        
    conn.commit()
    cur.close()
    conn.close()
    print(f"Thread {thread_id} finished.")

# Create threads
threads = []
for i in range(30):  # Adjust the number of threads as per your requirement
    t = threading.Thread(target=insert_data, args=(i,))
    threads.append(t)

# Start threads
for t in threads:
    t.start()

# Wait for all threads to finish
for t in threads:
    t.join()

print("All threads finished.")
