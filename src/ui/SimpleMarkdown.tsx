import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from './theme';
import { space } from './tokens';

type Block = { kind: 'h1' | 'h2' | 'quote' | 'li' | 'p'; text: string } | { kind: 'row'; cells: string[] };

function parse(md: string): Block[] {
  const out: Block[] = [];
  for (const raw of md.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) out.push({ kind: 'h2', text: line.slice(3) });
    else if (line.startsWith('# ')) out.push({ kind: 'h1', text: line.slice(2) });
    else if (line.startsWith('>')) out.push({ kind: 'quote', text: line.replace(/^>\s?/, '') });
    else if (/^[-*] /.test(line)) out.push({ kind: 'li', text: line.slice(2) });
    else if (line.startsWith('|')) {
      const cells = line.split('|').slice(1, -1).map((s) => s.trim());
      if (cells.every((c) => /^-+$/.test(c))) continue;   // 표의 구분선
      out.push({ kind: 'row', cells });
    } else out.push({ kind: 'p', text: line });
  }
  return out;
}

const strip = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`(.+?)`/g, '$1');

/** 약관 · 처리방침 초안 표시용 아주 작은 마크다운(제목 · 인용 · 목록 · 표 · 문단만). 링크 · 이미지는 지원하지 않는다. */
export function SimpleMarkdown({ md }: { md: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.wrap}>
      {parse(md).map((b, i) => {
        switch (b.kind) {
          case 'h1':
            return null;   // 제목은 시트 제목으로 이미 보인다
          case 'h2':
            return <Text key={i} variant="callout" weight={800} style={styles.h2}>{strip(b.text)}</Text>;
          case 'quote':
            return (
              <View key={i} style={[styles.quote, { borderColor: c.lineStrong, backgroundColor: c.surfaceSunken }]}>
                <Text variant="caption" color="inkMuted">{strip(b.text)}</Text>
              </View>
            );
          case 'li':
            return <Text key={i} variant="caption">{`• ${strip(b.text)}`}</Text>;
          case 'row':
            return <Text key={i} variant="caption" color="inkMuted">{b.cells.map(strip).join(' · ')}</Text>;
          default:
            return <Text key={i} variant="caption">{strip(b.text)}</Text>;
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  h2: { marginTop: space[3] },
  quote: { borderLeftWidth: 3, paddingVertical: space[2], paddingHorizontal: space[3], borderRadius: 8 },
});
