import React, { useEffect, useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Line, Path } from "react-native-svg";
import * as Haptics from "expo-haptics";
import { motion, type ThemePalette } from "@flexicredit/design-tokens";
import { formatINR } from "@flexicredit/utilities";

export function PressableScaleCard({
  children,
  onPress,
  onLongPress,
  disableMotion = false,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  disableMotion?: boolean;
  style?: object;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPressIn={() => {
          if (!disableMotion) scale.value = withTiming(0.975, { duration: 120 });
        }}
        onPressOut={() => {
          if (!disableMotion) scale.value = withTiming(1, { duration: 150 });
        }}
        onPress={() => {
          Haptics.selectionAsync().catch(() => undefined);
          onPress?.();
        }}
        onLongPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
          onLongPress?.();
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Horizontal swipeable deck for Personal / Business / Combined summary views
 * with accessible button pagination alternatives.
 */
export function SwipeableDeck({
  onSwipeLeft,
  onSwipeRight,
  disableMotion = false,
  children,
}: {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  disableMotion?: boolean;
  children: React.ReactNode;
}) {
  const translateX = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetX([-18, 18])
    .onUpdate((e) => {
      if (!disableMotion) {
        translateX.value = Math.max(-48, Math.min(48, e.translationX * 0.45));
      }
    })
    .onEnd((e) => {
      if (e.translationX < -42) {
        runOnJS(Haptics.selectionAsync)();
        runOnJS(onSwipeLeft)();
      } else if (e.translationX > 42) {
        runOnJS(Haptics.selectionAsync)();
        runOnJS(onSwipeRight)();
      }
      translateX.value = disableMotion ? 0 : withSpring(0, motion.spring);
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={animStyle}>{children}</Animated.View>
    </GestureDetector>
  );
}

/**
 * Swipe-to-reveal action tray + long-press quick menu on mobile ledger items.
 * Never destroys on single swipe: always confirms destructive deletion explicitly.
 */
export function SwipeableTransactionRow({
  title,
  subtitle,
  amountLabel,
  amountColor,
  palette,
  disableMotion = false,
  onConfirmDelete,
  onInspect,
}: {
  title: string;
  subtitle: string;
  amountLabel: string;
  amountColor: string;
  palette: ThemePalette;
  disableMotion?: boolean;
  onConfirmDelete: () => void;
  onInspect?: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const translateX = useSharedValue(0);

  const askDelete = () => {
    Alert.alert("Remove synthetic entry?", `Delete "${title}" (${amountLabel}) from your ledger?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
          onConfirmDelete();
        },
      },
    ]);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .onUpdate((e) => {
      if (!disableMotion && e.translationX < 0) {
        translateX.value = Math.max(-88, e.translationX);
      }
    })
    .onEnd((e) => {
      if (e.translationX < -45) {
        translateX.value = disableMotion ? -80 : withSpring(-80, motion.spring);
        runOnJS(setRevealed)(true);
      } else {
        translateX.value = disableMotion ? 0 : withSpring(0, motion.spring);
        runOnJS(setRevealed)(false);
      }
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={[styles.rowWrap, { backgroundColor: palette.semantic.stress.bg, borderColor: palette.border }]}>
      <TouchableOpacity
        accessibilityLabel={`Confirm delete ${title}`}
        onPress={askDelete}
        style={[styles.revealBtn, { backgroundColor: palette.semantic.stress.text }]}
      >
        <Text style={styles.revealBtnText}>Delete</Text>
      </TouchableOpacity>

      <GestureDetector gesture={pan}>
        <Animated.View style={animStyle}>
          <Pressable
            onPress={() => {
              if (revealed) {
                translateX.value = disableMotion ? 0 : withSpring(0, motion.spring);
                setRevealed(false);
              } else {
                onInspect?.();
              }
            }}
            onLongPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
              askDelete();
            }}
            style={[styles.rowFront, { backgroundColor: palette.surface }]}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={[styles.rowTitle, { color: palette.ink }]} numberOfLines={1}>
                {title}
              </Text>
              <Text style={[styles.rowSub, { color: palette.mutedText }]} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <Text style={[styles.rowAmt, { color: amountColor }]}>{amountLabel}</Text>
              <TouchableOpacity onPress={askDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={{ fontSize: 10, color: palette.semantic.stress.text, fontWeight: "700" }}>Remove</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/**
 * Interactive chart supporting pan drag-to-inspect crosshairs and pinch-to-zoom scale,
 * paired with accessible prev/next inspect controls.
 */
export function InteractiveTrendChart({
  values,
  labels,
  palette,
  hidden = false,
}: {
  values: number[];
  labels: string[];
  palette: ThemePalette;
  hidden?: boolean;
}) {
  const [inspectIdx, setInspectIdx] = useState<number>(Math.max(0, values.length - 1));
  const [zoomScale, setZoomScale] = useState(1);
  const w = 280;
  const h = 88;

  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);

  const coords = values.map((v, idx) => ({
    x: (idx / (values.length - 1)) * w,
    y: h - 10 - ((v - min) / span) * (h - 20),
    v,
    lbl: labels[idx] ?? `P${idx + 1}`,
  }));

  const d = coords.map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const activePt = coords[Math.min(coords.length - 1, Math.max(0, inspectIdx))] ?? coords[0]!;

  const updateIdxFromX = (xPos: number) => {
    const ratio = Math.max(0, Math.min(1, xPos / w));
    setInspectIdx(Math.round(ratio * (values.length - 1)));
  };

  const pan = Gesture.Pan().onUpdate((e) => {
    runOnJS(updateIdxFromX)(e.x);
  });

  const pinch = Gesture.Pinch().onUpdate((e) => {
    runOnJS(setZoomScale)(Math.max(1, Math.min(2, Number(e.scale.toFixed(2)))));
  });

  const composed = Gesture.Simultaneous(pan, pinch);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: palette.onPrimary }}>
          {activePt.lbl}: {hidden ? "₹ •••••" : formatINR(activePt.v)}
        </Text>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <TouchableOpacity
            onPress={() => setInspectIdx((i) => Math.max(0, i - 1))}
            style={styles.chartCtrl}
            accessibilityLabel="Inspect previous point"
          >
            <Text style={styles.chartCtrlText}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setInspectIdx((i) => Math.min(coords.length - 1, i + 1))}
            style={styles.chartCtrl}
            accessibilityLabel="Inspect next point"
          >
            <Text style={styles.chartCtrlText}>›</Text>
          </TouchableOpacity>
          {zoomScale > 1.05 && (
            <TouchableOpacity onPress={() => setZoomScale(1)} style={styles.chartCtrl}>
              <Text style={styles.chartCtrlText}>1× Reset</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <GestureDetector gesture={composed}>
        <View style={{ overflow: "hidden", transform: [{ scaleX: zoomScale }] }}>
          <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
            <Path d={d} stroke={palette.sand} strokeWidth={2.6} fill="none" />
            <Line
              x1={activePt.x}
              y1={6}
              x2={activePt.x}
              y2={h - 6}
              stroke="rgba(255,255,255,0.45)"
              strokeDasharray="3 3"
              strokeWidth={1.2}
            />
            <Circle cx={activePt.x} cy={activePt.y} r={4.5} fill={palette.onPrimary} stroke={palette.accent} strokeWidth={2} />
          </Svg>
        </View>
      </GestureDetector>
    </View>
  );
}

/**
 * Spring-physics swipe-to-dismiss mobile bottom sheet with accessible Close button.
 */
export function GestureBottomSheet({
  visible,
  onClose,
  title,
  palette,
  disableMotion = false,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  palette: ThemePalette;
  disableMotion?: boolean;
  children: React.ReactNode;
}) {
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (visible) translateY.value = 0;
  }, [visible, translateY]);

  const dragDismiss = Gesture.Pan()
    .activeOffsetY([10, 10])
    .onUpdate((e) => {
      if (e.translationY > 0 && !disableMotion) {
        translateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (e.translationY > 90) {
        runOnJS(onClose)();
      } else {
        translateY.value = disableMotion ? 0 : withSpring(0, motion.spring);
      }
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType={disableMotion ? "none" : "fade"} onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <GestureDetector gesture={dragDismiss}>
          <Animated.View style={[styles.sheetBox, { backgroundColor: palette.surface, borderColor: palette.border }, animStyle]}>
            <View style={[styles.sheetHandle, { backgroundColor: palette.borderStrong }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: palette.primary }]}>{title}</Text>
              <TouchableOpacity onPress={onClose} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: palette.mutedText }}>Close</Text>
              </TouchableOpacity>
            </View>
            {children}
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  rowWrap: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  revealBtn: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    justifyContent: "center",
    alignItems: "center",
  },
  revealBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  rowFront: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    minHeight: 54,
  },
  rowTitle: { fontSize: 13, fontWeight: "700", textTransform: "capitalize" },
  rowSub: { fontSize: 11, marginTop: 1 },
  rowAmt: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
  chartCtrl: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  chartCtrlText: { color: "#FFFCF8", fontSize: 11, fontWeight: "700" },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheetBox: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: 18,
    paddingBottom: 28,
    gap: 12,
  },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sheetTitle: { fontSize: 16, fontWeight: "700" },
});
