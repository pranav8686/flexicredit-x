import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Rect, Path } from "react-native-svg";
import { colors } from "@flexicredit/design-tokens";

export function MonthlyIncomeBarChart({
  series,
  primaryColor = colors.brand.espresso,
  expenseColor = colors.brand.champagneSand,
  labelColor = colors.brand.mutedText,
}: {
  series: Array<{ month: string; incomePaise: number; essentialExpensePaise: number }>;
  primaryColor?: string;
  expenseColor?: string;
  labelColor?: string;
}) {
  const recent = series.slice(-6);
  const maxVal = Math.max(
    1,
    ...recent.map((m) => Math.max(m.incomePaise, m.essentialExpensePaise)),
  );
  const width = 300;
  const height = 130;
  const barGroupWidth = width / Math.max(1, recent.length);

  return (
    <View style={styles.container}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {recent.map((m, idx) => {
          const incH = Math.max(4, (m.incomePaise / maxVal) * 100);
          const expH = Math.max(4, (m.essentialExpensePaise / maxVal) * 100);
          const x = idx * barGroupWidth + 8;
          return (
            <React.Fragment key={m.month}>
              <Rect x={x} y={115 - incH} width={14} height={incH} rx={4} fill={primaryColor} />
              <Rect x={x + 16} y={115 - expH} width={14} height={expH} rx={4} fill={expenseColor} />
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={styles.labelsRow}>
        {recent.map((m) => (
          <Text key={m.month} style={[styles.label, { color: labelColor }]}>
            {m.month.slice(5)}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function ScenarioSparkline({
  values,
  stroke = colors.brand.copper,
}: {
  values: number[];
  stroke?: string;
}) {
  if (values.length < 2) return null;
  const w = 280;
  const h = 72;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);

  const d = values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * w;
      const y = h - 8 - ((v - min) / span) * (h - 16);
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
      <Path d={d} stroke={stroke} strokeWidth={2.5} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 8 },
  labelsRow: { flexDirection: "row", justifyContent: "space-around", marginTop: 4 },
  label: { fontSize: 10, fontWeight: "600" },
});
