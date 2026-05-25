FROM dart:stable

WORKDIR /app

# Installer les dépendances système nécessaires pour sqlite3
RUN DEBIAN_FRONTEND=noninteractive apt-get update && \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    libsqlite3-0 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copier les fichiers de dépendances en premier (cache Docker)
COPY pubspec.yaml pubspec.lock ./
RUN dart pub get

# Copier tout le code source de l'API
COPY . .

# Rendre le serveur accessible
ENV PORT=8080
EXPOSE 8080

# Lancer l'API en mode JIT (Machine Virtuelle Dart) pour économiser la RAM sur Render
CMD ["dart", "run", "bin/server.dart"]
