FROM python:3.9

# Install dependencies
RUN pip install psycopg2

# Copy your script into the container
COPY load-test.py /load-test.py

# Command to execute your script
CMD ["python", "/load-test.py"]
