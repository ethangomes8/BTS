# BTS - Brasserie Terroir & Savoirs

Application web de gestion des stocks et du réapprovisionnement pour une brasserie artisanale. Projet réalisé dans le cadre du BTS SIO (épreuve E6).

## Table des matières

- [Aperçu](#aperçu)
- [Architecture](#architecture)
- [Structure du Projet](#structure-du-projet)
- [Installation](#installation)
- [Fonctionnalités](#fonctionnalités)
- [Base de données](#base-de-données)
- [API REST](#api-rest)
- [Utilisation](#utilisation)

## Aperçu

BTS est une plateforme de gestion complète pour les brasseries, permettant de :
- **Gérer le catalogue** de produits (CRUD complet)
- **Surveiller les stocks** avec un seuil critique visuel (pastille rouge)
- **Filtrer les stocks critiques** pour identifier rapidement les produits à réapprovisionner
- **Commander le réapprovisionnement** auprès de fournisseurs référencés
- **Consulter l'historique** des commandes passées

## Architecture

Le projet suit une architecture **client-serveur** à 3 couches :

```
┌─────────────────────────────────────────┐
│     Frontend (React 19 + Vite + TS)     │
│  - Interface admin responsive           │
│  - Gestion CRUD, filtres, commandes     │
│  - Déployé sur Vercel                   │
└──────────────┬──────────────────────────┘
               │ API REST (JSON)
┌──────────────▼──────────────────────────┐
│     Backend (Dart + Shelf)              │
│  - Authentification JWT                 │
│  - CRUD Produits, Types, Formats        │
│  - CRUD Fournisseurs, Commandes         │
│  - Déployé sur Render                   │
└──────────────┬──────────────────────────┘
               │ SQL
┌──────────────▼──────────────────────────┐
│     Base de données (SQLite)            │
│  - 7 tables relationnelles             │
│  - FK avec contraintes d'intégrité     │
└─────────────────────────────────────────┘
```

## Structure du Projet

```
BTS/
├── README.md
├── schema.sql                    # MLD complet (script SQL)
├── description_produit.txt       # Descriptions des produits
├── frontend/                     # Application React (Vite + TypeScript)
│   ├── src/
│   │   ├── api/                  # Client API (adminApi.ts, types.ts)
│   │   ├── auth/                 # Contexte d'authentification
│   │   ├── features/admin/       # Pages admin (Produits, Types, Formats, Commandes)
│   │   └── styles/               # CSS global (bts.css)
│   ├── public/images/            # Images des produits
│   ├── vercel.json               # Config Vercel
│   └── package.json
├── backend/                      # API Dart (Shelf + SQLite)
│   ├── bin/server.dart           # Point d'entrée du serveur
│   ├── lib/src/
│   │   ├── application/services/ # Services métier (produits, commandes, fournisseurs)
│   │   ├── domain/entities/      # Entités de domaine
│   │   ├── http/                 # Routeur API + middleware auth
│   │   └── infrastructure/db/    # Migration et seed SQLite
│   └── pubspec.yaml
└── produits-0[1-5].png           # Images des bouteilles
```

## Installation

### Prérequis

- **Node.js** (v18+) et npm
- **Dart SDK** (v3.0+)
- Git

### Étapes

1. **Cloner le repository**
   ```bash
   git clone https://github.com/ethangomes8/BTS.git
   cd BTS
   ```

2. **Installer et lancer le backend**
   ```bash
   cd backend
   dart pub get
   dart run bin/server.dart
   ```
   → L'API écoute sur `http://localhost:8080`

3. **Installer et lancer le frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   → L'interface est accessible sur `http://localhost:5173`

## Fonctionnalités

### Gestion des stocks
- **CRUD complet** des produits (nom, description, type, format, quantité, image)
- **Seuil critique** configurable par produit (défaut : 10 unités)
- **Indicateur visuel** : pastille rouge à côté des produits dont la quantité ≤ seuil critique
- **Filtrage** : boutons "Tous les produits" / "Stocks critiques" pour isoler les produits à réapprovisionner

### Réapprovisionnement
- **Sélection multiple** via checkboxes (uniquement pour les produits critiques)
- **Quantité par défaut** : double du seuil critique du produit
- **Choix du fournisseur** parmi ceux associés au produit
- **Commande** : INSERT dans la table `orders` + UPDATE du stock

### Historique des commandes
- Page dédiée accessible depuis le menu "Commandes"
- Tableau avec : date, produit, fournisseur, quantité, statut

### Autres fonctionnalités
- Authentification admin par JWT
- Gestion des types de produits (CRUD)
- Gestion des formats / bouteilles (CRUD)
- Gestion des fournisseurs (CRUD)

## Base de données

Le schéma complet est dans le fichier `schema.sql`. Les tables principales sont :

| Table | Description |
|-------|-------------|
| `admins` | Comptes administrateurs |
| `product_types` | Types de produits (Bière, Whisky, Gin) |
| `product_formats` | Formats / bouteilles (volume, degré alcool) |
| `stock_products` | Stock avec seuil critique |
| `suppliers` | Fournisseurs (nom, email) |
| `product_suppliers` | Association N:N produits ↔ fournisseurs |
| `orders` | Historique des commandes de réapprovisionnement |

### Requête clé — Création de commande

```sql
-- 1. Insertion de la commande
INSERT INTO orders (id, product_id, supplier_id, quantity, status, date)
VALUES (?, ?, ?, ?, 'pending', ?);

-- 2. Mise à jour du stock (réapprovisionnement)
UPDATE stock_products
SET quantity = quantity + ?, updated_at = ?
WHERE id = ?;
```

## API REST

### Routes principales

| Méthode | Route | Description |
|---------|-------|-------------|
| `POST` | `/auth/login` | Connexion admin |
| `GET` | `/admin/products` | Liste des produits (avec `criticalThreshold`) |
| `POST` | `/admin/products` | Créer un produit |
| `PUT` | `/admin/products/:id` | Modifier un produit |
| `DELETE` | `/admin/products/:id` | Supprimer un produit |
| `GET` | `/admin/suppliers` | Liste des fournisseurs |
| `GET` | `/admin/suppliers/product/:id` | Fournisseurs d'un produit |
| `GET` | `/admin/orders` | Historique des commandes |
| `POST` | `/admin/orders` | Créer une commande |

## Utilisation

### Connexion
Identifiants par défaut (définis via variables d'environnement) :
- **Email** : `admin@brasserie.fr`
- **Mot de passe** : `admin123`

### Flux de réapprovisionnement
1. Aller sur la page **Produits**
2. Cliquer sur **"Stocks critiques"** pour filtrer
3. **Cocher** les produits à réapprovisionner
4. **Ajuster** la quantité et choisir le fournisseur
5. Cliquer sur **"Commander"**
6. Vérifier dans la page **Commandes** que l'historique est enregistré

---

Projet BTS SIO E6 — Brasserie Terroir & Savoirs
