import '../../domain/entities/entities.dart';
import '../../infrastructure/db/app_database.dart';

class OrdersService {
  OrdersService(this._db);

  final AppDatabase _db;

  /// ─────────────────────────────────────────────────────────────────────────
  /// Requête clé : Création d'une commande de réapprovisionnement.
  /// INSERT dans orders + UPDATE du stock dans stock_products.
  /// ─────────────────────────────────────────────────────────────────────────
  String create({
    required String productId,
    required String supplierId,
    required int quantity,
  }) {
    if (quantity <= 0) throw ArgumentError('quantity must be > 0');

    // Vérifier que le produit existe
    final productExists = _db.raw.select(
      'SELECT id FROM stock_products WHERE id = ?',
      [productId],
    );
    if (productExists.isEmpty) throw StateError('Product not found');

    // Vérifier que le fournisseur existe
    final supplierExists = _db.raw.select(
      'SELECT id FROM suppliers WHERE id = ?',
      [supplierId],
    );
    if (supplierExists.isEmpty) throw StateError('Supplier not found');

    final id = _db.raw.select("SELECT lower(hex(randomblob(16))) as id").first['id'] as String;
    final now = DateTime.now().toUtc().toIso8601String();

    // ── REQUÊTE IMPORTANTE (INSERT commande) ──────────────────────────────
    _db.raw.execute('''
      INSERT INTO orders (id, product_id, supplier_id, quantity, status, date)
      VALUES (?, ?, ?, ?, 'pending', ?)
    ''', [id, productId, supplierId, quantity, now]);

    // ── REQUÊTE IMPORTANTE (UPDATE stock) ─────────────────────────────────
    _db.raw.execute('''
      UPDATE stock_products
      SET quantity = quantity + ?, updated_at = ?
      WHERE id = ?
    ''', [quantity, now, productId]);

    return id;
  }

  /// Liste toutes les commandes (historique) avec les noms de produits et fournisseurs.
  List<OrderView> list() {
    // ── REQUÊTE IMPORTANTE (SELECT historique avec jointures) ──────────────
    final rows = _db.raw.select('''
      SELECT
        o.id,
        sp.name AS product_name,
        s.name AS supplier_name,
        o.quantity,
        o.status,
        o.date
      FROM orders o
      JOIN stock_products sp ON o.product_id = sp.id
      JOIN suppliers s ON o.supplier_id = s.id
      ORDER BY o.date DESC
    ''');

    return rows.map((r) {
      return OrderView(
        id: r['id'] as String,
        productName: r['product_name'] as String,
        supplierName: r['supplier_name'] as String,
        quantity: r['quantity'] as int,
        status: r['status'] as String,
        date: r['date'] as String,
      );
    }).toList();
  }
}
