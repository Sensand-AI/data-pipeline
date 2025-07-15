FROM postgis/postgis:16-3.4

RUN apt-get update -y
RUN apt-get update -y && apt-get install --no-install-recommends git make build-essential postgresql-server-dev-16 clang-13 llvm-13 llvm-13-dev -y
RUN apt-get clean
RUN rm -rf /var/cache/apt/lists

RUN git clone https://github.com/pgpartman/pg_partman && cd pg_partman && make install
RUN git clone https://github.com/citusdata/pg_cron.git && cd pg_cron && make && make install
