import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ApiError } from '@/api/client';
import { reviewApi } from '@/api/commerce';
import { Button, Card, InlineError } from '@/components/ui';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Approved reviews from Laravel. Moderation happens on the server; a new review may wait for approval. */
export function ReviewsSection({ slug }: { slug: string }) {
  const token = useSessionStore((s) => s.token);
  const queryClient = useQueryClient();
  const reviews = useQuery({ queryKey: ['reviews', slug], queryFn: () => reviewApi.list(slug, 1) });

  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: () => reviewApi.create(slug, { rating, title: title.trim() || undefined, body: body.trim() }),
    onSuccess: (res) => {
      setNotice(res.message);
      setRating(0);
      setTitle('');
      setBody('');
      setFormError(null);
      if (res.data.is_approved) void queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
    },
    onError: (e) => setFormError(e instanceof ApiError ? e.message : 'Could not send your review.'),
  });

  const canSubmit = rating >= 1 && body.trim().length >= 10 && !submit.isPending;

  return (
    <Card>
      <Text style={styles.label}>{t(t('Reviews'))}</Text>
      {reviews.isPending ? <Text style={styles.muted}>{t(t('Loading reviews…'))}</Text> : null}
      {reviews.isError ? <Text style={styles.muted}>{t(t('Reviews are unavailable right now.'))}</Text> : null}
      {reviews.data && reviews.data.data.length === 0 ? <Text style={styles.muted}>{t(t('No reviews yet.'))}</Text> : null}
      {reviews.data?.data.map((r) => (
        <View key={r.id} style={styles.review}>
          <Text style={styles.stars} accessibilityLabel={`${r.rating} out of 5 stars`}>
            {'★'.repeat(r.rating)}
            {'☆'.repeat(5 - r.rating)}
          </Text>
          {r.title ? <Text style={styles.reviewTitle}>{r.title}</Text> : null}
          <Text style={styles.body}>{r.body}</Text>
          <Text style={styles.muted}>{r.reviewer_name}</Text>
        </View>
      ))}

      {token ? (
        <View style={styles.form}>
          <Text style={styles.label}>{t(t('Write a review'))}</Text>
          <View style={styles.starRow} accessibilityRole="radiogroup">
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
                accessibilityState={{ checked: rating === n }}
                onPress={() => setRating(n)}
                style={styles.starBtn}
              >
                <Text style={[styles.starText, n <= rating && styles.starOn]}>★</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            accessibilityLabel={t(t('Review title'))}
            placeholder={t(t('Title (optional)'))}
            placeholderTextColor={colors.muted}
            value={title}
            onChangeText={setTitle}
            maxLength={120}
            style={styles.input}
          />
          <TextInput
            accessibilityLabel={t(t('Review text'))}
            placeholder={t(t('How was it? (at least 10 characters)'))}
            placeholderTextColor={colors.muted}
            value={body}
            onChangeText={setBody}
            multiline
            maxLength={2000}
            style={[styles.input, styles.area]}
          />
          <InlineError message={formError} />
          {notice ? <Text style={styles.success}>{notice}</Text> : null}
          <Button label={t(t('Submit review'))} disabled={!canSubmit} loading={submit.isPending} onPress={() => submit.mutate()} />
        </View>
      ) : (
        <Text style={styles.muted}>{t(t('Sign in to write a review.'))}</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: spacing.sm, textTransform: 'uppercase' },
  muted: { fontSize: 14, color: colors.muted },
  body: { fontSize: 15, color: colors.charcoal, lineHeight: 21 },
  review: { gap: 4, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  stars: { color: colors.gold, fontSize: 16 },
  reviewTitle: { fontWeight: '700', color: colors.charcoal },
  form: { marginTop: spacing.md, gap: spacing.sm },
  starRow: { flexDirection: 'row', gap: 4 },
  starBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  starText: { fontSize: 30, color: colors.border },
  starOn: { color: colors.gold },
  input: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: 16, color: colors.charcoal, backgroundColor: colors.offWhite },
  area: { minHeight: 96, textAlignVertical: 'top' },
  success: { color: colors.success, fontWeight: '600' },
});
