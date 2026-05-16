import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { Verification } from '@carssharekg/shared-types';
import VerificationDetail from '@/components/VerificationDetail';
import styles from './VerificationsPage.module.css';

interface VerRowProps {
  v: Verification;
  selectedId: string | null | undefined;
  onSelect: (v: Verification) => void;
}

function VerRow({ v, selectedId, onSelect }: VerRowProps) {
  return (
    <div
      className={[styles.row, selectedId === v.id ? styles.rowSelected : ''].join(' ')}
      onClick={() => onSelect(v)}
    >
      <div className={styles.avatar}>{v.userId.slice(0, 2).toUpperCase()}</div>
      <div className={styles.info}>
        <p className={styles.userId}>{v.userId}</p>
        <p className={styles.docsCount}>
          {[v.passportFrontUrl, v.passportBackUrl, v.licenseFrontUrl, v.licenseBackUrl]
            .filter(Boolean).length} / 4 документов
        </p>
      </div>
      {v.status === 'pending' && <span className={styles.pendingDot}>●</span>}
      {v.status === 'approved' && <span style={{ color: '#22c55e', fontSize: 13 }}>✓</span>}
      {v.status === 'rejected' && <span style={{ color: '#ef4444', fontSize: 13 }}>✗</span>}
    </div>
  );
}

export default function VerificationsPage() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Verification | null>(null);

  const { data: verifications = [] } = useQuery({
    queryKey: ['admin', 'verifications'],
    queryFn: () => apiFetch<Verification[]>('/admin/verifications'),
  });

  const pending = verifications.filter((v) => v.status === 'pending');
  const processed = verifications.filter((v) => v.status !== 'pending');

  function handleAction() {
    setSelected(null);
    queryClient.invalidateQueries({ queryKey: ['admin', 'verifications'] });
  }

  return (
    <div className={styles.root}>
      <div className={styles.list}>
        <h2 className={styles.pageTitle}>Верификации</h2>

        {pending.length > 0 && (
          <>
            <p className={styles.sectionLabel}>Ожидают проверки — {pending.length}</p>
            {pending.map((v) => <VerRow key={v.id} v={v} selectedId={selected?.id} onSelect={setSelected} />)}
          </>
        )}

        {processed.length > 0 && (
          <>
            <p className={styles.sectionLabel} style={{ marginTop: 16 }}>Обработанные</p>
            {processed.map((v) => <VerRow key={v.id} v={v} selectedId={selected?.id} onSelect={setSelected} />)}
          </>
        )}

        {verifications.length === 0 && (
          <p className={styles.empty}>Верификаций нет</p>
        )}
      </div>

      {selected && (
        <VerificationDetail
          verification={selected}
          onAction={handleAction}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
