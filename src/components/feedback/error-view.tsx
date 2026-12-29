import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { Problem } from '@/lib/describe-error';
import { childTestId } from '@/lib/test-ids';
import { MIN_TOUCH } from '@/theme/tokens';

type Props = { problem: Problem; onRetry?: () => void; testID?: string };

const ErrorView = ({ problem, onRetry, testID }: Props) => {
  const { t } = useTranslation();
  const retryLabel = t('action.retry');
  const retryTestID = childTestId(testID, 'retry-button');
  return (
    // A scroll view so the navigator can inset it below a translucent header.
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      accessibilityRole="alert"
      testID={testID}
    >
      <Text style={styles.title}>{t(`problem.${problem.kind}.title`)}</Text>
      <Text style={styles.body}>{t(`problem.${problem.kind}.body`)}</Text>
      {problem.canRetry && onRetry ? (
        <Pressable
          testID={retryTestID}
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
          onPress={onRetry}
          style={styles.button}
        >
          <Text style={styles.buttonLabel}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.space.lg,
    gap: theme.space.sm,
  },
  title: { fontSize: theme.font.title, fontWeight: '600', color: theme.colors.text },
  body: { fontSize: theme.font.body, color: theme.colors.textMuted, textAlign: 'center' },
  button: {
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    justifyContent: 'center',
    paddingHorizontal: theme.space.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.accent,
    marginTop: theme.space.sm,
  },
  buttonLabel: { fontSize: theme.font.body, fontWeight: '600', color: theme.colors.onAccent },
}));

export { ErrorView };
