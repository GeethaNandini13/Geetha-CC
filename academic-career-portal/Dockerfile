FROM eclipse-temurin:21-jdk-noble
RUN apt-get update && apt-get install -y --no-install-recommends gcc g++ libc6-dev python3 && rm -rf /var/lib/apt/lists/*
RUN useradd -m runner
WORKDIR /app
COPY . .
USER runner
EXPOSE 8000
CMD ["python3", "server.py", "--host", "0.0.0.0"]
