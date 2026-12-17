import { Text, TextInput, View, StyleSheet } from 'react-native';

import { colors, radius, spacing } from '@/theme/colors';

export function Field({
  label,
  error,
  input,
}: {
  label: string;
  error?: string;
  input: React.ComponentProps<typeof TextInput>;
}) {
  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? undefined}
        placeholderTextColor={colors.muted}
        style={[fieldStyles.input, error ? fieldStyles.inputError : null]}
        {...input}
      />
      {error ? <Text accessibilityRole="alert" style={fieldStyles.error}>{error}</Text> : null}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontSize: 13, fontWeight: '600', color: colors.charcoal },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.charcoal,
  },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: 13 },
});
