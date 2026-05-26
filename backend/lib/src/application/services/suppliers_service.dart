import '../../domain/entities/entities.dart';
import '../../infrastructure/db/app_database.dart';

class SuppliersService {
  SuppliersService(this._db);

  final AppDatabase _db;

  /// Liste tous les fournisseurs.
  List<Supplier> list() {
    final rows = _db.raw.select('''
      SELECT id, name, email
      FROM suppliers
      ORDER BY name ASC
    ''');

    return rows.map((r) {
      return Supplier(
        id: r['id'] as String,
        name: r['name'] as String,
        email: r['email'] as String,
      );
    }).toList();
  }

  /// Liste les fournisseurs associés à un produit donné.
  List<Map<String, dynamic>> listForProduct(String productId) {
    final rows = _db.raw.select('''
      SELECT s.id, s.name, s.email, ps.unit_price
      FROM suppliers s
      JOIN product_suppliers ps ON s.id = ps.supplier_id
      WHERE ps.product_id = ?
      ORDER BY s.name ASC
    ''', [productId]);

    return rows.map((r) => {
      'id': r['id'] as String,
      'name': r['name'] as String,
      'email': r['email'] as String,
      'unitPrice': r['unit_price'] as double,
    }).toList();
  }

  /// Crée un nouveau fournisseur.
  String create({
    required String name,
    required String email,
  }) {
    final n = name.trim();
    if (n.isEmpty) throw ArgumentError('name is required');

    final id = _db.raw.select("SELECT lower(hex(randomblob(16))) as id").first['id'] as String;
    _db.raw.execute(
      'INSERT INTO suppliers (id, name, email) VALUES (?, ?, ?)',
      [id, n, email.trim()],
    );
    return id;
  }

  /// Met à jour un fournisseur.
  void update({
    required String id,
    required String name,
    required String email,
  }) {
    final exists = _db.raw.select('SELECT id FROM suppliers WHERE id = ?', [id]);
    if (exists.isEmpty) throw StateError('Supplier not found');

    _db.raw.execute(
      'UPDATE suppliers SET name = ?, email = ? WHERE id = ?',
      [name.trim(), email.trim(), id],
    );
  }

  /// Supprime un fournisseur.
  void delete(String id) {
    final exists = _db.raw.select('SELECT id FROM suppliers WHERE id = ?', [id]);
    if (exists.isEmpty) throw StateError('Supplier not found');

    _db.raw.execute('DELETE FROM suppliers WHERE id = ?', [id]);
  }
}
