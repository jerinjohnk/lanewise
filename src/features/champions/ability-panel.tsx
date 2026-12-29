// The five abilities as a row of icons; the chosen one is explained underneath.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import type { Champion } from '@/api/champion';
import { PressableScale } from '@/components/ui/pressable-scale';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { abilityIcon, passiveIcon } from '@/lib/ddragon';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';

const KEYS = ['Q', 'W', 'E', 'R'];
const ICON = 52;

type Props = { champion: Champion; version: string };

const AbilityPanel = ({ champion, version }: Props) => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(0);

  const abilities = [
    {
      slot: t('champion.passive'),
      short: 'P',
      name: champion.passive.name,
      description: champion.passive.description,
      icon: passiveIcon(version, champion.passive.image.full),
      facts: [] as string[],
    },
    ...champion.spells.slice(0, 4).map((spell, index) => ({
      slot: KEYS[index] ?? '',
      short: KEYS[index] ?? '',
      name: spell.name,
      description: spell.description,
      icon: abilityIcon(version, spell.image.full),
      facts: [
        spell.cooldownBurn && spell.cooldownBurn !== '0'
          ? t('champion.cooldown', { value: spell.cooldownBurn })
          : '',
        spell.costBurn && spell.costBurn !== '0'
          ? t('champion.cost', { value: `${spell.costBurn} ${champion.partype}`.trim() })
          : '',
      ].filter(Boolean),
    })),
  ];
  const current = abilities[selected] ?? abilities[0];

  if (!current) {
    return null;
  }

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        {abilities.map((ability, index) => {
          const isSelected = index === selected;
          return (
            <PressableScale
              key={ability.short}
              testID={testIdFor(TEST_IDS.champion.abilityButton, index)}
              haptic
              accessibilityLabel={t('champion.abilityLabel', {
                slot: ability.slot,
                name: ability.name,
              })}
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                setSelected(index);
              }}
              style={styles.ability}
            >
              <View style={isSelected ? styles.ringSelected : styles.ring}>
                <RemoteIcon uri={ability.icon} size={ICON} />
              </View>
              <Text style={isSelected ? styles.keySelected : styles.key}>{ability.short}</Text>
            </PressableScale>
          );
        })}
      </View>
      {/* Keyed so the text of the next ability fades in instead of snapping. */}
      <Animated.View key={selected} entering={FadeIn.duration(200)} style={styles.detail}>
        <Text style={styles.slot}>{current.slot}</Text>
        <Text testID={TEST_IDS.champion.abilityText} style={styles.name}>
          {current.name}
        </Text>
        {current.facts.length > 0 ? (
          <Text style={styles.facts}>{current.facts.join('  ·  ')}</Text>
        ) : null}
        <Text style={styles.description}>{current.description}</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => {
  const ring = { padding: 3, borderRadius: theme.radius.md, borderWidth: 2 } as const;
  const key = { fontSize: theme.font.caption, fontWeight: '800' } as const;
  return {
    root: { gap: theme.space.md },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    ability: { alignItems: 'center', gap: theme.space.xs },
    ring: { ...ring, borderColor: theme.colors.border },
    ringSelected: { ...ring, borderColor: theme.colors.accent },
    key: { ...key, color: theme.colors.textMuted },
    keySelected: { ...key, color: theme.colors.accent },
    detail: { gap: theme.space.xs },
    slot: {
      fontSize: theme.font.caption,
      fontWeight: '800',
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      color: theme.colors.accent,
    },
    name: {
      fontSize: theme.font.title,
      fontFamily: theme.family.display,
      fontWeight: '700',
      color: theme.colors.text,
    },
    facts: { fontSize: theme.font.small, fontWeight: '600', color: theme.colors.highlight },
    description: { fontSize: theme.font.body, lineHeight: 23, color: theme.colors.textMuted },
  };
});

export { AbilityPanel };
