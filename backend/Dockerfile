# ─── Stage 1 : Build ────────────────────────────────────────────────────────
FROM dart:stable AS builder

WORKDIR /app

# Copier les fichiers de dépendances en premier (cache Docker)
COPY pubspec.yaml pubspec.lock ./
RUN dart pub get

# Copier tout le code source
COPY . .

# Compiler en exécutable natif (plus rapide au démarrage)
RUN dart compile exe bin/server.dart -o bin/server

# ─── Stage 2 : Image minimale de production ──────────────────────────────────
FROM debian:bookworm-slim

WORKDIR /app

# Installer les dépendances système nécessaires pour sqlite3
RUN DEBIAN_FRONTEND=noninteractive apt-get update && \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    libsqlite3-0 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copier uniquement l'exécutable compilé depuis le builder
COPY --from=builder /app/bin/server ./bin/server

# Copier le fichier de descriptions produits (utilisé au seed)
COPY --from=builder /app/../description_produit.txt ./description_produit.txt 2>/dev/null || true

# Rendre l'exécutable bien... exécutable
RUN chmod +x ./bin/server

# Render injecte automatiquement $PORT
ENV PORT=8080
EXPOSE 8080

CMD ["./bin/server"]
