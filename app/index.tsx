import { StyleSheet, Text, View } from 'react-native';

export default function Index() {
  return (
    <View style={styles.root}>
      <Text accessibilityRole="header" style={styles.title}>
        NARU
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '700' },
});
