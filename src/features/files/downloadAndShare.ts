import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { API_URL } from '@/config/env';

/**
 * Downloads an authorised file from the API and opens the share sheet.
 * Used for invoices and CSV reports. The bearer token is sent with the request, never in the URL.
 */
export async function downloadAndShare(
  path: string,
  token: string,
  fileName: string,
  mimeType: string,
): Promise<void> {
  const destination = new File(Paths.cache, fileName);
  const file = await File.downloadFileAsync(`${API_URL}${path}`, destination, {
    headers: { Authorization: `Bearer ${token}`, Accept: mimeType },
    idempotent: true,
  });
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName });
}
