FROM --platform=linux/amd64 public.ecr.aws/lambda/nodejs:20 AS base

FROM base AS builder

WORKDIR ${LAMBDA_TASK_ROOT}

# Copy package.json and package-lock.json to download dependencies
COPY package*.json ./
RUN npm install
# Copy the rest of the working directory contents into the container
COPY / ./

RUN npm run build

FROM base AS layers

WORKDIR ${LAMBDA_TASK_ROOT}

# Copy package.json and package-lock.json to download dependencies
COPY package*.json ./
# Install NPM dependencies for function
RUN npm install --production

FROM base AS runner

WORKDIR ${LAMBDA_TASK_ROOT}

# Ref: https://docs.datadoghq.com/serverless/aws_lambda/installation/nodejs/?tab=containerimage
COPY --from=public.ecr.aws/datadog/lambda-extension:latest /opt/extensions/ /opt/extensions

COPY --from=builder ${LAMBDA_TASK_ROOT}/dist .
COPY --from=layers ${LAMBDA_TASK_ROOT}/node_modules ./node_modules

# Ref: https://docs.datadoghq.com/serverless/aws_lambda/installation/nodejs/?tab=containerimage
ENV DD_LAMBDA_HANDLER="dist/main.handler"
ENV DD_SERVICE="data-processing"

CMD ["node_modules/datadog-lambda-js/dist/handler.handler"]
