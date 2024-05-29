FROM public.ecr.aws/lambda/nodejs:20

COPY . .

RUN npm run build

# TODO: Does not need everything
# TODO: Add datadog layer

CMD ["dist/main.handler"]
