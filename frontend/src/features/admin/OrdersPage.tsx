import { useEffect, useState } from 'react'

import { useAuth } from '../../auth/AuthContext'
import StatusMessage from '../../components/StatusMessage'
import { formatError } from '../../utils/errorUtils'
import { getOrders } from '../../api/adminApi'
import type { OrderView } from '../../api/types'

export default function OrdersPage() {
  const { token } = useAuth()

  const [items, setItems] = useState<OrderView[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadOrders() {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const orders = await getOrders(token)
      setItems(orders)
    } catch (e) {
      setError(formatError(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  function formatDate(iso: string): string {
    try {
      const d = new Date(iso)
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return iso
    }
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <section className="bts-card">
        <h2 style={{ marginTop: 0 }}>📋 Historique des commandes</h2>

        {loading ? <div>Chargement...</div> : null}
        <StatusMessage message={error} type="error" onClose={() => setError(null)} />

        <table className="bts-table" aria-label="Historique des commandes">
          <thead>
            <tr>
              <th>Date</th>
              <th>Produit</th>
              <th>Fournisseur</th>
              <th>Quantité</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id}>
                <td>{formatDate(o.date)}</td>
                <td style={{ fontWeight: 600 }}>{o.productName}</td>
                <td>{o.supplierName}</td>
                <td>+{o.quantity}</td>
                <td>
                  <span className={`bts-status-badge ${o.status === 'pending' ? 'pending' : 'completed'}`}>
                    {o.status === 'pending' ? 'En cours' : 'Terminée'}
                  </span>
                </td>
              </tr>
            ))}
            {items.length === 0 && !loading ? (
              <tr>
                <td colSpan={5} style={{ color: '#6f6a7d' }}>
                  Aucune commande passée pour le moment.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  )
}
