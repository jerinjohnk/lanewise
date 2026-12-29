// Riot's required notice for third-party products. Keep the wording as it is.
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const LegalNotice = () => {
  const { t } = useTranslation();
  return <Text style={styles.text}>{t('legal.notice')}</Text>;
};

const styles = StyleSheet.create((theme) => ({
  text: { fontSize: theme.font.caption, lineHeight: 16, color: theme.colors.textMuted },
}));

export { LegalNotice };
