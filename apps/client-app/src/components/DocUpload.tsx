import { useState } from 'react';
import { apiFetch } from '@/api/client';
import styles from './DocUpload.module.css';

interface Props {
  field: 'passportFront' | 'passportBack' | 'licenseFront' | 'licenseBack';
  label: string;
  uploaded: boolean;
  onUploaded: () => void;
}

export default function DocUpload({ field, label, uploaded, onUploaded }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const { uploadUrl } = await apiFetch<{ uploadUrl: string; documentUrl: string }>(
        '/verification/upload',
        {
          method: 'POST',
          body: JSON.stringify({ field, contentType: file.type }),
        }
      );

      await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      onUploaded();
    } finally {
      setLoading(false);
    }
  }

  const labelClass = [
    styles.uploadLabel,
    uploaded ? styles.uploaded : '',
    loading ? styles.loading : '',
  ].filter(Boolean).join(' ');

  return (
    <label className={labelClass}>
      {loading ? 'Загрузка...' : uploaded ? `✓ ${label}` : `↑ ${label}`}
      <input type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} disabled={loading} />
    </label>
  );
}
