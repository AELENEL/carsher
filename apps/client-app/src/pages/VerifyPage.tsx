import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DocUpload from '@/components/DocUpload';
import { useAuthStore } from '@/stores/auth';
import styles from './VerifyPage.module.css';

const DOCS = [
  { field: 'passportFront' as const, label: 'Паспорт (страница с фото)' },
  { field: 'passportBack' as const, label: 'Паспорт (страница с пропиской)' },
  { field: 'licenseFront' as const, label: 'Водительское (лицевая сторона)' },
  { field: 'licenseBack' as const, label: 'Водительское (оборотная сторона)' },
];

export default function VerifyPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [uploaded, setUploaded] = useState<Set<string>>(new Set());

  if (user?.status === 'verified') {
    navigate('/');
    return null;
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Верификация аккаунта</h2>
      <p className={styles.subtitle}>
        Загрузите фотографии документов. После проверки (обычно до 30 минут) вам станут доступны автомобили.
      </p>

      <div className={styles.docList}>
        {DOCS.map((doc) => (
          <DocUpload
            key={doc.field}
            field={doc.field}
            label={doc.label}
            uploaded={uploaded.has(doc.field)}
            onUploaded={() => setUploaded((prev) => new Set([...prev, doc.field]))}
          />
        ))}
      </div>

      {uploaded.size === 4 && (
        <div className={styles.successBox}>
          <p className={styles.successText}>✓ Все документы загружены! Ожидайте проверки.</p>
        </div>
      )}

      <p className={styles.counter}>{uploaded.size} из 4 документов загружено</p>
    </div>
  );
}
