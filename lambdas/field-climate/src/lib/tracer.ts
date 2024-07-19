import tracer from "dd-trace";

tracer.init({
  env: process.env.ENVIRONMENT,
  service: process.env.DD_SERVICE_NAME,
  runtimeMetrics: true,
  profiling: true,
  logInjection: true,
});
tracer.use("pino");

export default tracer;
