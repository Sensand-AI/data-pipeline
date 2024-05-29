FROM --platform=linux/amd64 node:20-bullseye-slim AS builder

USER node

WORKDIR /home/node/data-pipeline

COPY --chown=node:node data-processing/ ./data-processing/

WORKDIR /home/node/data-pipeline/data-processing

RUN cat package.json
RUN npm ci --no-audit --progress=false
RUN npm run build
RUN npm prune --production

FROM public.ecr.aws/lambda/nodejs:20

# Ref: https://docs.datadoghq.com/serverless/aws_lambda/installation/nodejs/?tab=containerimage
COPY --from=public.ecr.aws/datadog/lambda-extension:latest /opt/extensions/ /opt/extensions

ARG FUNCTION_DIR="/var/task"
RUN mkdir -p ${FUNCTION_DIR}
WORKDIR ${FUNCTION_DIR}

COPY --from=builder /home/node/data-pipeline/data-processing/package.json ./package.json
COPY --from=builder /home/node/data-pipeline/data-processing/package-lock.json ./package-lock.json
COPY --from=builder /home/node/data-pipeline/data-processing/node_modules/ ./node_modules/
COPY --from=builder /home/node/data-pipeline/data-processing/dist ./dist

RUN npm ci

# Ref: https://docs.datadoghq.com/serverless/aws_lambda/installation/nodejs/?tab=containerimage
ENV DD_LAMBDA_HANDLER="dist/main.handler"
ENV DD_SERVICE="data-processing"

CMD ["node_modules/datadog-lambda-js/dist/handler.handler"]
