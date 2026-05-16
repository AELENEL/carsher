import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { Transaction } from '@carssharekg/shared-types';
import styles from './TransactionsPage.module.css';

const TYPE_LABELS: Record<string, string> = {
  topup: 'Пополнение',
  trip_charge: 'Поездка',
  refund: 'Возврат',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ожидание',
  completed: 'Выполнено',
  failed: 'Ошибка',
};

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  completed: '#22c55e',
  failed: '#ef4444',
};

export default function TransactionsPage() {
  const { data: transactions = [] } = useQuery({
    queryKey: ['admin', 'transactions'],
    queryFn: () => apiFetch<Transaction[]>('/admin/transactions'),
  });

  return (
    <div>
      <h2 className={styles.pageTitle}>Транзакции</h2>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Дата</th>
            <th>Пользователь</th>
            <th>Тип</th>
            <th>Метод</th>
            <th>Сумма</th>
            <th>Статус</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx.id}>
              <td className={styles.date}>
                {new Date(tx.createdAt).toLocaleString('ru-RU', {
                  day: 'numeric', month: 'short',
                  hour: '2-digit', minute: '2-digit',
                })}
              </td>
              <td className={styles.mono}>{tx.userId.slice(0, 8)}…</td>
              <td>{TYPE_LABELS[tx.type] ?? tx.type}</td>
              <td>{tx.paymentMethod}</td>
              <td className={tx.type === 'topup' ? styles.positive : styles.negative}>
                {tx.type === 'topup' ? '+' : '-'}{tx.amount} с
              </td>
              <td>
                <span
                  className={styles.statusBadge}
                  style={{
                    color: STATUS_COLORS[tx.status] ?? '#888',
                    borderColor: `${STATUS_COLORS[tx.status] ?? '#888'}44`,
                  }}
                >
                  {STATUS_LABELS[tx.status] ?? tx.status}
                </span>
              </td>
            </tr>
          ))}
          {transactions.length === 0 && (
            <tr>
              <td colSpan={6} className={styles.empty}>Транзакций нет</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
