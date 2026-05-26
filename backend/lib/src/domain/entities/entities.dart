class AdminUser {
  final String id;
  final String email;
  final String passwordHash;

  const AdminUser({
    required this.id,
    required this.email,
    required this.passwordHash,
  });
}

class ProductType {
  final String id;
  final String name;

  const ProductType({
    required this.id,
    required this.name,
  });
}

class ProductFormat {
  final String id;
  final String label;
  final int volumeMl;
  final double alcoholPercent;

  const ProductFormat({
    required this.id,
    required this.label,
    required this.volumeMl,
    required this.alcoholPercent,
  });
}

class StockProduct {
  final String id;
  final String name;
  final String description;
  final String typeId;
  final String formatId;
  final int quantity;
  final String imageKey;
  final int criticalThreshold;

  const StockProduct({
    required this.id,
    required this.name,
    required this.description,
    required this.typeId,
    required this.formatId,
    required this.quantity,
    required this.imageKey,
    required this.criticalThreshold,
  });
}

class StockProductView {
  final String id;
  final String name;
  final String description;
  final String typeName;
  final String formatLabel;
  final int quantity;
  final String imageKey;
  final int criticalThreshold;

  const StockProductView({
    required this.id,
    required this.name,
    required this.description,
    required this.typeName,
    required this.formatLabel,
    required this.quantity,
    required this.imageKey,
    required this.criticalThreshold,
  });
}

class Supplier {
  final String id;
  final String name;
  final String email;

  const Supplier({
    required this.id,
    required this.name,
    required this.email,
  });
}

class ProductSupplier {
  final String productId;
  final String supplierId;
  final double unitPrice;

  const ProductSupplier({
    required this.productId,
    required this.supplierId,
    required this.unitPrice,
  });
}

class Order {
  final String id;
  final String productId;
  final String supplierId;
  final int quantity;
  final String status; // 'pending', 'completed'
  final String date;

  const Order({
    required this.id,
    required this.productId,
    required this.supplierId,
    required this.quantity,
    required this.status,
    required this.date,
  });
}

class OrderView {
  final String id;
  final String productName;
  final String supplierName;
  final int quantity;
  final String status;
  final String date;

  const OrderView({
    required this.id,
    required this.productName,
    required this.supplierName,
    required this.quantity,
    required this.status,
    required this.date,
  });
}

