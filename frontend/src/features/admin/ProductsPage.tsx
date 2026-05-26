import { useEffect, useMemo, useState } from 'react'

import { useAuth } from '../../auth/AuthContext'
import StatusMessage from '../../components/StatusMessage'
import { formatError } from '../../utils/errorUtils'
import {
  createOrder,
  createProduct,
  deleteProduct,
  getFormats,
  getProducts,
  getSuppliers,
  getSuppliersForProduct,
  getTypes,
  updateProduct,
} from '../../api/adminApi'
import type { StockFormat, StockProductView, StockType, Supplier, ProductSupplier } from '../../api/types'
import { useConfirm } from '../../components/confirm/ConfirmContext'

const imageOptions = [
  'produits-01.png',
  'produits-02.png',
  'produits-03.png',
  'produits-04.png',
  'produits-05.png',
] as const

type FilterMode = 'all' | 'critical'

export default function ProductsPage() {
  const { token } = useAuth()
  const confirm = useConfirm()

  const [types, setTypes] = useState<StockType[]>([])
  const [formats, setFormats] = useState<StockFormat[]>([])
  const [items, setItems] = useState<StockProductView[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Filtre
  const [filter, setFilter] = useState<FilterMode>('all')

  // Formulaire de création/modification
  const [editId, setEditId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [typeId, setTypeId] = useState('')
  const [formatId, setFormatId] = useState('')
  const [quantity, setQuantity] = useState<number>(0)
  const [criticalThreshold, setCriticalThreshold] = useState<number>(10)
  const [imageKey, setImageKey] = useState<string>(imageOptions[0])

  // Sélection pour commande
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [orderQuantities, setOrderQuantities] = useState<Record<string, number>>({})
  const [orderSuppliers, setOrderSuppliers] = useState<Record<string, string>>({})
  const [productSuppliers, setProductSuppliers] = useState<Record<string, ProductSupplier[]>>({})

  const imageSrc = useMemo(() => `/images/${imageKey}`, [imageKey])

  const filteredItems = useMemo(() => {
    if (filter === 'critical') {
      return items.filter((p) => p.quantity <= p.criticalThreshold)
    }
    return items
  }, [items, filter])

  const criticalCount = useMemo(() => {
    return items.filter((p) => p.quantity <= p.criticalThreshold).length
  }, [items])

  // Max seuil critique parmi les produits sélectionnés
  const maxSelectedThreshold = useMemo(() => {
    if (selectedIds.size === 0) return 10
    let max = 0
    for (const pid of selectedIds) {
      const p = items.find((i) => i.id === pid)
      if (p && p.criticalThreshold > max) max = p.criticalThreshold
    }
    return max || 10
  }, [selectedIds, items])

  async function loadAll() {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const [t, f, p, s] = await Promise.all([
        getTypes(token),
        getFormats(token),
        getProducts(token),
        getSuppliers(token),
      ])
      setTypes(t)
      setFormats(f)
      setItems(p)
      setSuppliers(s)

      // Default selections when creating a new product
      if (!editId) {
        setTypeId(t[0]?.id ?? '')
        setFormatId(f[0]?.id ?? '')
      }
    } catch (e) {
      setError(formatError(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Charger les fournisseurs d'un produit quand il est sélectionné
  async function loadProductSuppliers(productId: string) {
    if (!token) return
    try {
      const ps = await getSuppliersForProduct(token, productId)
      setProductSuppliers((prev) => ({ ...prev, [productId]: ps }))
      // Définir le fournisseur par défaut
      if (ps.length > 0) {
        setOrderSuppliers((prev) => ({ ...prev, [productId]: prev[productId] ?? ps[0].id }))
      }
    } catch {
      // fallback : utiliser la liste globale
    }
  }

  function toggleSelect(productId: string, product: StockProductView) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(productId)) {
        next.delete(productId)
      } else {
        next.add(productId)
        // Charger les fournisseurs pour ce produit
        loadProductSuppliers(productId)
      }
      return next
    })
  }

  // Recalculer les quantités par défaut quand la sélection change
  useEffect(() => {
    if (selectedIds.size === 0) return
    const defaultQty = maxSelectedThreshold * 2
    setOrderQuantities(() => {
      const updated: Record<string, number> = {}
      for (const pid of selectedIds) {
        updated[pid] = defaultQty
      }
      return updated
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds, maxSelectedThreshold])

  async function handleOrder() {
    if (!token) return
    if (selectedIds.size === 0) return

    const ok = await confirm({
      title: 'Confirmer la commande',
      message: `Vous allez passer ${selectedIds.size} commande(s) de réapprovisionnement. Continuer ?`,
      confirmText: 'Commander',
    })
    if (!ok) return

    try {
      for (const productId of selectedIds) {
        const qty = orderQuantities[productId] ?? 20
        const supplierId = orderSuppliers[productId]
        if (!supplierId) {
          throw new Error(`Veuillez sélectionner un fournisseur pour chaque produit.`)
        }
        await createOrder(token, {
          productId,
          supplierId,
          quantity: qty,
        })
      }
      setSuccess(`${selectedIds.size} commande(s) passée(s) avec succès !`)
      setSelectedIds(new Set())
      setOrderQuantities({})
      setOrderSuppliers({})
      await loadAll()
    } catch (e) {
      setError(formatError(e))
    }
  }

  return (
    <div className="bts-grid">
      <section className="bts-card">
        <h2 style={{ marginTop: 0 }}>Stocks de produits</h2>

        {/* ── Bouton filtre toggle ──────────────────────────── */}
        <div className="bts-filter-bar">
          <button
            className={`bts-filter-btn critical ${filter === 'critical' ? 'active' : ''}`}
            onClick={() => setFilter(filter === 'critical' ? 'all' : 'critical')}
          >
            <span className="bts-dot red" />
            Stocks critiques ({criticalCount})
          </button>
        </div>

        {loading ? <div>Chargement...</div> : null}
        <StatusMessage message={error} type="error" onClose={() => setError(null)} />
        <StatusMessage message={success} type="success" onClose={() => setSuccess(null)} />

        <table className="bts-table" aria-label="Liste produits">
          <thead>
            <tr>
              <th>Produit</th>
              <th>Type</th>
              <th>Format</th>
              <th>Quantité</th>
              <th>Image</th>
              <th style={{ width: 280 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((p) => {
              const isCritical = p.quantity <= p.criticalThreshold
              const isSelected = selectedIds.has(p.id)

              return (
                <tr key={p.id} className={isCritical ? 'bts-row-critical' : ''}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{p.name}</div>
                    <div style={{ color: '#6f6a7d', fontSize: 13 }}>{p.description.slice(0, 40)}{p.description.length > 40 ? '…' : ''}</div>
                  </td>
                  <td>{p.typeName}</td>
                  <td>{p.formatLabel}</td>
                  <td>
                    <div className="bts-qty-cell">
                      {p.quantity}
                      {isCritical && <span className="bts-dot red" title={`Seuil critique : ${p.criticalThreshold}`} />}
                    </div>
                  </td>
                  <td>
                    <img className="bts-thumb" src={`/images/${p.imageKey}`} alt={p.imageKey} />
                  </td>
                  <td>
                    <div className="bts-inline">
                      <button
                        className="bts-btn"
                        onClick={() => {
                          setEditId(p.id)
                          setName(p.name)
                          setDescription(p.description)
                          setCriticalThreshold(p.criticalThreshold)

                          const matchingType = types.find((t) => t.name === p.typeName)
                          const matchingFormat = formats.find((f) => f.label === p.formatLabel)
                          setTypeId(matchingType?.id ?? '')
                          setFormatId(matchingFormat?.id ?? '')
                          setQuantity(p.quantity)
                          setImageKey(p.imageKey)
                        }}
                      >
                        Modifier
                      </button>
                      <button
                        className="bts-btn"
                        onClick={async () => {
                          if (!token) return
                          const ok = await confirm({
                            title: 'Supprimer le produit',
                            message: 'Confirmer la suppression de ce produit ?',
                            confirmText: 'Supprimer',
                            tone: 'danger',
                          })
                          if (!ok) return
                          try {
                            await deleteProduct(token, p.id)
                            if (editId === p.id) {
                              setEditId(null)
                              setName('')
                              setDescription('')
                            }
                            await loadAll()
                          } catch (e) {
                            setError(formatError(e))
                          }
                        }}
                      >
                        Supprimer
                      </button>
                      {isCritical && (
                        <label className="bts-checkbox-label" title="Sélectionner pour réapprovisionner">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(p.id, p)}
                          />
                        </label>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
            {filteredItems.length === 0 && !loading ? (
              <tr>
                <td colSpan={6} style={{ color: '#6f6a7d' }}>
                  {filter === 'critical' ? 'Aucun stock critique. Tout va bien !' : 'Aucun produit en stock.'}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>

      </section>

      <aside className="bts-card">
        {selectedIds.size > 0 ? (
          /* ── Panneau de commande ── */
          <>
            <h3 style={{ marginTop: 0 }}>Commande de réapprovisionnement</h3>
            <div className="bts-form">
              {Array.from(selectedIds).map((pid) => {
                const product = items.find((p) => p.id === pid)
                if (!product) return null
                return (
                  <div key={pid} className="bts-order-card">
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>{product.name}</div>
                    <div className="bts-inline">
                      <div className="bts-field" style={{ flex: 1 }}>
                        <label>Quantité</label>
                        <input
                          type="number"
                          min={1}
                          value={orderQuantities[pid] ?? maxSelectedThreshold * 2}
                          onChange={(e) =>
                            setOrderQuantities((q) => ({ ...q, [pid]: Number(e.target.value) }))
                          }
                        />
                      </div>
                      <div className="bts-field" style={{ flex: 1 }}>
                        <label>Fournisseur</label>
                        <select
                          value={orderSuppliers[pid] ?? ''}
                          onChange={(e) =>
                            setOrderSuppliers((s) => ({ ...s, [pid]: e.target.value }))
                          }
                        >
                          <option value="" disabled>Choisir...</option>
                          {(productSuppliers[pid] ?? suppliers).map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )
              })}

              <button className="bts-btn primary" onClick={handleOrder}>
                Commander ({selectedIds.size} produit{selectedIds.size > 1 ? 's' : ''})
              </button>
            </div>
          </>
        ) : (
          /* ── Panneau créer/modifier ── */
          <>
            <h3 style={{ marginTop: 0 }}>{editId ? 'Modifier' : 'Créer'}</h3>

            <div className="bts-form">
              <div className="bts-inline" style={{ justifyContent: 'space-between' }}>
                <div className="bts-inline">
                  <div style={{ fontWeight: 700 }}>Aperçu</div>
                  <img className="bts-thumb" src={imageSrc} alt="Aperçu produit" />
                </div>
              </div>

          <div className="bts-field">
            <label>Produit (nom)</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Whisky" />
          </div>

          <div className="bts-field">
            <label>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="bts-inline">
            <div className="bts-field" style={{ flex: 1 }}>
              <label>Type</label>
              <select value={typeId} onChange={(e) => setTypeId(e.target.value)}>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="bts-field" style={{ flex: 1 }}>
              <label>Format</label>
              <select value={formatId} onChange={(e) => setFormatId(e.target.value)}>
                {formats.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bts-inline">
            <div className="bts-field" style={{ flex: 1 }}>
              <label>Quantité</label>
              <input type="number" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
            </div>

            <div className="bts-field" style={{ flex: 1 }}>
              <label>Seuil critique</label>
              <input type="number" value={criticalThreshold} onChange={(e) => setCriticalThreshold(Number(e.target.value))} />
            </div>
          </div>

          <div className="bts-field">
            <label>Image</label>
            <select value={imageKey} onChange={(e) => setImageKey(e.target.value)}>
              {imageOptions.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div className="bts-inline">
            <button
              className="bts-btn primary"
              onClick={async () => {
                if (!token) return
                try {
                  if (!name.trim() || !description.trim() || !typeId || !formatId || !imageKey) {
                    throw new Error('Champs obligatoires manquants')
                  }

                  if (editId) {
                    const ok = await confirm({
                      title: 'Modifier le produit',
                      message: 'Confirmer la modification de ce produit ?',
                      confirmText: 'Enregistrer',
                    })
                    if (!ok) return
                    await updateProduct(token, editId, {
                      name,
                      description,
                      typeId,
                      formatId,
                      quantity,
                      imageKey,
                      criticalThreshold,
                    })
                  } else {
                    await createProduct(token, {
                      name,
                      description,
                      typeId,
                      formatId,
                      quantity,
                      imageKey,
                      criticalThreshold,
                    })
                  }

                  setEditId(null)
                  setName('')
                  setDescription('')
                  await loadAll()
                } catch (e) {
                  setError(formatError(e))
                }
              }}
            >
              {editId ? 'Enregistrer' : 'Ajouter'}
            </button>

            {editId ? (
              <button
                className="bts-btn"
                onClick={() => {
                  setEditId(null)
                  setName('')
                  setDescription('')
                  setQuantity(0)
                  setCriticalThreshold(10)
                  setImageKey(imageOptions[0])
                }}
              >
                Annuler
              </button>
            ) : null}
          </div>
        </div>
          </>
        )}
      </aside>
    </div>
  )
}
