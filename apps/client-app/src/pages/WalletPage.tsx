// apps/client-app/src/pages/WalletPage.tsx
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { Transaction, User } from '@carssharekg/shared-types';
import TopUpModal from '@/components/TopUpModal';
import styles from './WalletPage.module.css';

const TYPE_LABELS: Record<string, string> = {
  topup: 'Пополнение',
  trip_charge: 'Поездка',
  refund: 'Возврат',
};

export default function WalletPage() {
  const [showTopUp, setShowTopUp] = useState(false);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => apiFetch<User>('/users/me'),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => apiFetch<Transaction[]>('/payments/transactions'),
  });

  function handleTopUpSuccess() {
    setShowTopUp(false);
    queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
  }

  return (
    <div className={styles.page}>
      <div className={styles.balanceCard}>
        <p className={styles.balanceLabel}>Ваш баланс</p>
        <p className={styles.balanceAmount}>
          {user?.balance ?? '—'} <span className={styles.currency}>сом</span>
        </p>
        <button className={styles.topUpBtn} onClick={() => setShowTopUp(true)}>
          + Пополнить
        </button>
      </div>

      <h3 className={styles.sectionTitle}>История</h3>

      <div className={styles.txList}>
        {transactions.length === 0 && (
          <p className={styles.empty}>Транзакций пока нет</p>
        )}
        {transactions.map((tx) => (
          <div key={tx.id} className={styles.txRow}>
            <div>
              <p className={styles.txType}>{TYPE_LABELS[tx.type] ?? tx.type}</p>
              <p className={styles.txDate}>
                {new Date(tx.createdAt).toLocaleString('ru-RU', {
                  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                })}
              </p>
            </div>
            <p className={tx.type === 'topup' ? styles.amountPositive : styles.amountNegative}>
              {tx.type === 'topup' ? '+' : '-'}{tx.amount} сом
            </p>
          </div>
        ))}
      </div>

      {showTopUp && (
        <TopUpModal onClose={() => setShowTopUp(false)} onSuccess={handleTopUpSuccess} />
      )}
    </div>
  );
}
