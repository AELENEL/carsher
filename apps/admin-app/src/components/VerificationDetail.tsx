import { useState } from 'react';
import { apiFetch } from '@/api/client';
import type { Verification } from '@carssharekg/shared-types';
import styles from './VerificationDetail.module.css';

interface Props {
  verification: Verification;
  onAction: () => void;
  onClose: () => void;
}

const DOC_FIELDS: [keyof Verification, string][] = [
  ['passportFrontUrl', 'Паспорт (фото)'],
  ['passportBackUrl', 'Паспорт (прописка)'],
  ['licenseFrontUrl', 'В/У лицевая'],
  ['licenseBackUrl', 'В/У оборотная'],
];

export default function VerificationDetail({ verification, onAction, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  async function approve() {
    setLoading(true);
    try {
      await apiFetch(`/admin/verifications/${verification.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'approved' }),
      });
      onAction();
    } finally {
      setLoading(false);
    }
  }

  async function reject() {
    if (!rejectNote.trim()) return;
    setLoading(true);
    try {
      await apiFetch(`/admin/verifications/${verification.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'rejected', adminNote: rejectNote }),
      });
      onAction();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Документы</h3>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>
      </div>

      <p className={styles.userId}>{verification.userId}</p>

      <div className={styles.docsGrid}>
        {DOC_FIELDS.map(([field, label]) => {
          const url = verification[field] as string | undefined;
          return (
            <div key={field} className={styles.docCell}>
              <p className={styles.docLabel}>{label}</p>
              {url ? (
                <a href={url} target="_blank" rel="noreferrer">
                  <img src={url} alt={label} className={styles.docImg} />
                </a>
              ) : (
                <div className={styles.docMissing}>Нет</div>
              )}
            </div>
          );
        })}
      </div>

      {verification.status === 'pending' && !showRejectInput && (
        <div className={styles.actions}>
          <button className={styles.approveBtn} onClick={approve} disabled={loading}>
            ✓ Одобрить
          </button>
          <button className={styles.rejectBtn} onClick={() => setShowRejectInput(true)} disabled={loading}>
            ✗ Отклонить
          </button>
        </div>
      )}

      {verification.status === 'pending' && showRejectInput && (
        <div className={styles.rejectForm}>
          <textarea
            className={styles.noteInput}
            placeholder="Причина отклонения..."
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            rows={3}
          />
          <div className={styles.actions}>
            <button
              className={styles.rejectBtn}
              onClick={reject}
              disabled={loading || !rejectNote.trim()}
            >
              Подтвердить
            </button>
            <button className={styles.cancelBtn} onClick={() => setShowRejectInput(false)}>
              Отмена
            </button>
          </div>
        </div>
      )}

      {verification.status !== 'pending' && (
        <div className={styles.reviewed}>
          <p style={{ color: verification.status === 'approved' ? '#22c55e' : '#ef4444' }}>
            {verification.status === 'approved' ? '✓ Одобрен' : '✗ Отклонён'}
          </p>
          {verification.adminNote && <p className={styles.adminNote}>{verification.adminNote}</p>}
        </div>
      )}
    </div>
  );
}
