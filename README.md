# BTS - Brasserie Terroir & Savoirs

Application web de gestion des stocks et du réapprovisionnement pour une brasserie artisanale.  
Projet réalisé dans le cadre du BTS SIO (épreuve E6).

## Table des matières

- [Architecture](#architecture)
- [Installation](#installation)
- [Fonctionnalités](#fonctionnalités)
- [Base de données](#base-de-données)
- [API REST](#api-rest)
- [Requêtes Postman](#requêtes-postman)
- [SonarQube](#sonarqube)

## Architecture

Architecture **client-serveur** à 3 couches :

```
┌─────────────────────────────────────────┐
│     Frontend (React 19 + Vite + TS)     │
│  - Interface admin responsive           │
│  - Filtres, commandes, historique       │
└──────────────┬──────────────────────────┘
               │ API REST (JSON)
┌──────────────▼──────────────────────────┐
│     Backend (Dart + Shelf)              │
│  - Authentification JWT                 │
│  - CRUD Produits, Fournisseurs          │
│  - Commandes de réapprovisionnement     │
└──────────────┬──────────────────────────┘
               │ SQL
┌──────────────▼──────────────────────────┐
│     Base de données (SQLite)            │
│  - 7 tables relationnelles             │
│  - Contraintes FK, indexes             │
└─────────────────────────────────────────┘
```

### Structure du backend (Dart)

```
backend/
├── bin/server.dart                        # Point d'entrée
├── lib/src/
│   ├── http/api_router.dart               # Routes API (Shelf Router)
│   ├── application/services/              # Logique métier
│   │   ├── products_service.dart          # CRUD produits + seuil critique
│   │   ├── suppliers_service.dart         # CRUD fournisseurs
│   │   ├── orders_service.dart            # Commandes (INSERT + UPDATE stock)
│   │   ├── types_service.dart             # CRUD types
│   │   ├── formats_service.dart           # CRUD formats
│   │   └── auth_service.dart              # Authentification JWT
│   ├── domain/entities/entities.dart       # Classes de données
│   └── infrastructure/db/app_database.dart # Migration et seed SQLite
└── pubspec.yaml
```

### Structure du frontend (React)

```
frontend/
├── src/
│   ├── api/adminApi.ts              # Client API REST
│   ├── api/types.ts                 # Types TypeScript
│   ├── features/admin/
│   │   ├── ProductsPage.tsx         # Stocks, filtres, commandes
│   │   ├── OrdersPage.tsx           # Historique des commandes
│   │   ├── TypesPage.tsx            # Gestion des types
│   │   ├── FormatsPage.tsx          # Gestion des formats
│   │   └── AdminLayout.tsx          # Layout + menu navigation
│   └── styles/bts.css               # Styles globaux
└── package.json
```

## Installation

### Prérequis

- **Node.js** (v18+) et npm
- **Dart SDK** (v3.0+)
- Git

### Lancer le projet

```bash
# 1. Cloner
git clone https://github.com/ethangomes8/BTS.git
cd BTS

# 2. Backend
cd backend
dart pub get
dart run bin/server.dart
# → API sur http://localhost:8080

# 3. Frontend (dans un autre terminal)
cd frontend
npm install
npm run dev
# → Interface sur http://localhost:5173
```

### Identifiants par défaut

| Champ | Valeur |
|-------|--------|
| Email | `admin@brasserie.local` |
| Mot de passe | `Admin1234!` |

## Fonctionnalités

### Gestion des stocks
- CRUD complet des produits (nom, description, type, format, quantité, image)
- **Seuil critique** configurable par produit
- **Pastille rouge** à côté de la quantité quand le stock est critique
- **Bouton filtre** pour isoler les produits à réapprovisionner

### Réapprovisionnement
- Checkboxes à côté des produits critiques
- Panneau de commande dans le volet droit avec quantité et fournisseur
- Quantité par défaut = double du seuil critique le plus élevé parmi les produits sélectionnés
- La commande fait un INSERT dans `orders` et un UPDATE du stock

### Historique des commandes
- Page dédiée "Commandes" dans le menu
- Tableau : date, produit, fournisseur, quantité, statut

## Base de données

Le schéma complet est dans `schema.sql`. Les 7 tables :

| Table | Description |
|-------|-------------|
| `admins` | Comptes administrateurs |
| `product_types` | Types (Bière, Whisky, Gin) |
| `product_formats` | Formats / bouteilles |
| `stock_products` | Stock avec seuil critique |
| `suppliers` | Fournisseurs (nom, email) |
| `product_suppliers` | Association N:N produits ↔ fournisseurs |
| `orders` | Historique des commandes |

### Requêtes SQL clés

**Création de commande** (dans `orders_service.dart`) :
```sql
INSERT INTO orders (id, product_id, supplier_id, quantity, status, date)
VALUES (?, ?, ?, ?, 'pending', ?);

UPDATE stock_products SET quantity = quantity + ? WHERE id = ?;
```

**Historique avec jointures** :
```sql
SELECT o.id, sp.name, s.name, o.quantity, o.status, o.date
FROM orders o
JOIN stock_products sp ON o.product_id = sp.id
JOIN suppliers s ON o.supplier_id = s.id
ORDER BY o.date DESC;
```

## API REST

| Méthode | Route | Description |
|---------|-------|-------------|
| `POST` | `/auth/login` | Connexion (retourne un JWT) |
| `GET` | `/admin/products` | Liste des produits |
| `POST` | `/admin/products` | Créer un produit |
| `PUT` | `/admin/products/:id` | Modifier un produit |
| `DELETE` | `/admin/products/:id` | Supprimer un produit |
| `GET` | `/admin/types` | Liste des types |
| `GET` | `/admin/formats` | Liste des formats |
| `GET` | `/admin/suppliers` | Liste des fournisseurs |
| `GET` | `/admin/suppliers/product/:id` | Fournisseurs d'un produit |
| `GET` | `/admin/orders` | Historique des commandes |
| `POST` | `/admin/orders` | Créer une commande |

## Requêtes Postman

### 1. Se connecter

```
POST http://localhost:8080/auth/login
Content-Type: application/json

{
  "email": "admin@brasserie.local",
  "password": "Admin1234!"
}
```

Copier le `token` de la réponse.

### 2. Lister les produits

```
GET http://localhost:8080/admin/products
Authorization: Bearer <token>
```

### 3. Lister les fournisseurs

```
GET http://localhost:8080/admin/suppliers
Authorization: Bearer <token>
```

### 4. Créer une commande

```
POST http://localhost:8080/admin/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": "<copier un id produit>",
  "supplierId": "<copier un id fournisseur>",
  "quantity": 12
}
```

### 5. Voir l'historique

```
GET http://localhost:8080/admin/orders
Authorization: Bearer <token>
```

## SonarQube

Le projet inclut un fichier `sonar-project.properties` à la racine.

Pour lancer l'analyse :
```bash
sonar-scanner
```

---

Projet BTS SIO E6 — Brasserie Terroir & Savoirs
