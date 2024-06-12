FROM public.ecr.aws/lambda/python:3.10

ARG \
    AWS_DEFAULT_REGION=${AWS_DEFAULT_REGION:-"us-east-1"} \
    AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID:-""} \
    AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY:-""} \
    AWS_SESSION_TOKEN=${AWS_SESSION_TOKEN:-""}

ENV \
    AWS_DEFAULT_REGION=${AWS_DEFAULT_REGION} \
    AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID} \
    AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY} \
    AWS_SESSION_TOKEN=${AWS_SESSION_TOKEN}

COPY --from=public.ecr.aws/datadog/lambda-extension:latest /opt/extensions/ /opt/extensions

# Copy requirements.txt
COPY requirements.txt ${LAMBDA_TASK_ROOT}

# Install the specified packages
RUN pip install --no-cache-dir -r ${LAMBDA_TASK_ROOT}/requirements.txt

# Copy function code
COPY app/ ${LAMBDA_TASK_ROOT}/app

ENV DD_LAMBDA_HANDLER="app.lambda_function.lambda_handler"
# Some datadog specific environment variables
ENV DD_SERVICE="ama-lambda"
ENV DD_CAPTURE_LAMBDA_PAYLOAD=true
ENV DD_APM_ENABLED=true
ENV DD_TRACE_ENABLED=true
ENV DD_SERVERLESS_FLUSH_STRATEGY="end"

CMD ["datadog_lambda.handler.handler"]