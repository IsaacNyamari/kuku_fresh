import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';

import { API_URL } from '@/config/env';
import { Button, InlineError } from '@/components/ui';
import { useSessionStore } from '@/store/session';
import { t } from '@/i18n';

/**
 * Downloads the invoice PDF from Laravel with the bearer token, then opens the system share sheet.
 * The PDF is produced by the same template as the website; the app never builds it.
 */
export function InvoiceButton({ orderNumber }: { orderNumber: string }) {
  const token = useSessionStore((s) => s.token);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const destination = new File(Paths.cache, `invoice-${orderNumber}.pdf`);
      const file = await File.downloadFileAsync(`${API_URL}/orders/${orderNumber}/invoice`, destination, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf' },
        idempotent: true,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Invoice ${orderNumber}` });
      } else {
        setError(t('Sharing is not available on this device. The invoice was saved to the app cache.'));
      }
    } catch {
      setError(t('Could not download the invoice. Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <InlineError message={error} />
      <Button label={t(t('Download invoice'))} variant="secondary" loading={busy} onPress={() => void open()} />
    </>
  );
}
