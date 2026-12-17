import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { businessApi, type BusinessInput } from '@/api/commerce';
import { ApiError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button, Card, InlineError, LoadingState } from '@/components/ui';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const STATUS_TEXT: Record<string, string> = {
  pending: 'Waiting for approval. Commercial pricing applies once our team approves your account.',
  approved: 'Approved. Commercial pricing applies to eligible products.',
  rejected: 'Not approved. See the reason below and update your details if needed.',
};

export default function BusinessScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['business'], queryFn: businessApi.show });
  const [form, setForm] = useState<Record<keyof BusinessInput, string>>({
    business_name: '',
    business_type: '',
    contact_person: '',
    business_phone: '',
    business_email: '',
    business_address: '',
    registration_number: '',
    tax_pin: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile.data) {
      const p = profile.data;
      setForm({
        business_name: p.business_name ?? '',
        business_type: p.business_type ?? '',
        contact_person: p.contact_person ?? '',
        business_phone: p.business_phone ?? '',
        business_email: p.business_email ?? '',
        business_address: p.business_address ?? '',
        registration_number: p.registration_number ?? '',
        tax_pin: p.tax_pin ?? '',
      });
    }
  }, [profile.data]);

  if (profile.isPending) return <LoadingState />;

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    const next: Record<string, string> = {};
    if (form.business_name.trim().length < 2) next.business_name = 'Enter the business name.';
    if (form.contact_person.trim().length < 2) next.contact_person = 'Enter the contact person.';
    if (form.business_phone.replace(/\D/g, '').length < 9) next.business_phone = 'Enter a valid phone number.';
    if (!form.business_email.includes('@')) next.business_email = 'Enter a valid email address.';
    if (form.business_address.trim().length < 5) next.business_address = 'Enter the business address.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body: BusinessInput = {
      business_name: form.business_name.trim(),
      business_type: form.business_type.trim() || null,
      contact_person: form.contact_person.trim(),
      business_phone: form.business_phone.trim(),
      business_email: form.business_email.trim(),
      business_address: form.business_address.trim(),
      registration_number: form.registration_number.trim() || null,
      tax_pin: form.tax_pin.trim() || null,
    };

    setSaving(true);
    setServerError(null);
    setSaved(false);
    try {
      const updated = await businessApi.save(body);
      queryClient.setQueryData(['business'], updated);
      setSaved(true);
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors: Record<string, string> = {};
        for (const key of Object.keys(form)) {
          const message = error.fieldError(key);
          if (message) fieldErrors[key] = message;
        }
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) setServerError(error.message);
      } else {
        setServerError('Could not save your business details. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const status = profile.data?.approval_status;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: t('Business account') }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {status ? (
          <Card>
            <Text style={styles.label}>{t(t('Approval status'))}</Text>
            <Text style={styles.status}>{status.charAt(0).toUpperCase() + status.slice(1)}</Text>
            <Text style={styles.body}>{t(STATUS_TEXT[status])}</Text>
            {status === 'rejected' && profile.data?.rejection_reason ? (
              <Text style={styles.warning}>Reason: {profile.data.rejection_reason}</Text>
            ) : null}
          </Card>
        ) : (
          <Text style={styles.body}>{t(t('Register your business to request commercial pricing and business invoices.'))}</Text>
        )}

        <Field label={t(t('Business name'))} error={errors.business_name} input={{ value: form.business_name, onChangeText: set('business_name') }} />
        <Field label={t(t('Business type (optional)'))} input={{ value: form.business_type, onChangeText: set('business_type') }} />
        <Field label={t(t('Contact person'))} error={errors.contact_person} input={{ value: form.contact_person, onChangeText: set('contact_person') }} />
        <Field label={t(t('Business phone'))} error={errors.business_phone} input={{ value: form.business_phone, onChangeText: set('business_phone'), keyboardType: 'phone-pad' }} />
        <Field label={t(t('Business email'))} error={errors.business_email} input={{ value: form.business_email, onChangeText: set('business_email'), autoCapitalize: 'none', keyboardType: 'email-address' }} />
        <Field label={t(t('Business address'))} error={errors.business_address} input={{ value: form.business_address, onChangeText: set('business_address'), multiline: true }} />
        <Field label={t(t('Registration number (optional)'))} input={{ value: form.registration_number, onChangeText: set('registration_number') }} />
        <Field label={t(t('KRA PIN (optional)'))} input={{ value: form.tax_pin, onChangeText: set('tax_pin'), autoCapitalize: 'characters' }} />

        <InlineError message={serverError} />
        {saved ? <Text style={styles.success}>{t(t('Business details saved.'))}</Text> : null}
        <Button label={t(t('Save business details'))} loading={saving} onPress={() => void submit()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase' },
  status: { fontSize: 20, fontWeight: '700', color: colors.forest, marginTop: 4 },
  body: { fontSize: 14, color: colors.charcoal, marginTop: 4 },
  warning: { fontSize: 14, color: colors.danger, marginTop: spacing.sm },
  success: { color: colors.success, fontWeight: '600' },
});
