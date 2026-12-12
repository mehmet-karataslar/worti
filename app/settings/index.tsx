import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenHeader } from "../../src/components";
import {
  AppTab,
  PreferencesTab,
  ReportTab,
} from "../../src/components/parents";
import { getAllLicenses } from "../../src/core/content/repository";
import { useResponsiveLayout } from "../../src/hooks/useResponsiveLayout";
import { useAppStore } from "../../src/stores/useAppStore";
import {
  resolveUpdateAction,
  useUpdaterStore,
} from "../../src/stores/useUpdaterStore";
import { Colors, Radii, Shadows, Spacing } from "../../src/theme";

type TabId = "report" | "preferences" | "app";

const TABS: ReadonlyArray<{
  id: TabId;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}> = [
  { id: "report", label: "Rapor", icon: "bar-chart" },
  { id: "preferences", label: "Ayarlar", icon: "options" },
  { id: "app", label: "Uygulama", icon: "phone-portrait" },
];

/** Don't ask GitHub again when the answer is this fresh. */
const RECHECK_AFTER_MS = 10 * 60 * 1000;

function isTabId(value: unknown): value is TabId {
  return value === "report" || value === "preferences" || value === "app";
}

export default function ParentsAreaScreen() {
  const layout = useResponsiveLayout();
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<TabId>(
    isTabId(initialTab) ? initialTab : "report",
  );
  const resetProgress = useAppStore((s) => s.resetProgress);

  const licenses = useMemo(() => getAllLicenses(), []);
  const [licensesOpen, setLicensesOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const updateAction = useUpdaterStore(
    (s) =>
      resolveUpdateAction({
        phase: s.phase,
        checking: s.checking,
        updateInfo: s.updateInfo,
        downloadingVersion: s.downloadingVersion,
      }).kind,
  );
  const needsAttention =
    updateAction === "download" ||
    updateAction === "downloading" ||
    updateAction === "install";

  useEffect(() => {
    if (isTabId(initialTab)) setTab(initialTab);
  }, [initialTab]);

  // Opening the parents' area reads the real download state from the system and,
  // quietly, whether a newer version exists, so the update button is already right.
  useEffect(() => {
    const updater = useUpdaterStore.getState();
    void updater.syncNativeStatus().then(() => {
      const { lastCheckedAt } = useUpdaterStore.getState();
      if (!lastCheckedAt || Date.now() - lastCheckedAt > RECHECK_AFTER_MS) {
        void useUpdaterStore.getState().checkUpdate({ silent: true });
      }
    });
  }, []);

  const shellWidth = layout.isMobile ? "100%" : 780;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader
        title="Veli Alanı"
        accentColor={Colors.purple}
        maxWidth={layout.isMobile ? undefined : 780}
      />

      <View
        style={[
          styles.tabShell,
          { maxWidth: shellWidth, paddingHorizontal: layout.horizontalPadding },
        ]}
      >
        <View style={styles.tabBar} accessibilityRole="tablist">
          {TABS.map((item) => {
            const active = item.id === tab;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={item.label}
                onPress={() => setTab(item.id)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Ionicons
                  name={item.icon}
                  size={18}
                  color={active ? Colors.textOnColor : Colors.textSecondary}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {item.label}
                </Text>
                {item.id === "app" && needsAttention ? (
                  <View style={styles.tabDot} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        key={tab}
        contentContainerStyle={[
          styles.content,
          { maxWidth: shellWidth, paddingHorizontal: layout.horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {tab === "report" ? <ReportTab /> : null}
        {tab === "preferences" ? <PreferencesTab /> : null}
        {tab === "app" ? (
          <AppTab
            onOpenLicenses={() => setLicensesOpen(true)}
            onResetProgress={() => setConfirmResetOpen(true)}
          />
        ) : null}
      </ScrollView>

      <Modal
        visible={licensesOpen}
        animationType="slide"
        onRequestClose={() => setLicensesOpen(false)}
      >
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
          <ScreenHeader
            title="Medya lisansları"
            subtitle={`${licenses.length} kayıt`}
            maxWidth={layout.isMobile ? undefined : 780}
            onBack={() => setLicensesOpen(false)}
          />
          <FlatList
            data={licenses}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.licenseList,
              { maxWidth: shellWidth, width: "100%", alignSelf: "center" },
            ]}
            renderItem={({ item }) => (
              <View style={styles.licenseItem}>
                <Text style={styles.licTitle}>{item.title}</Text>
                <Text style={styles.licMeta}>
                  {item.license} • {item.author}
                </Text>
                <Text style={styles.licUrl} numberOfLines={1}>
                  {item.sourceUrl}
                </Text>
              </View>
            )}
          />
        </SafeAreaView>
      </Modal>

      <Modal
        visible={confirmResetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmResetOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>İlerleme silinsin mi?</Text>
            <Text style={styles.confirmBody}>
              Bu cihazdaki favoriler, dinlenen kelimeler, oyun sonuçları ve süre
              kayıtları silinir. Bu işlem geri alınamaz. Boyamalar ve ayarlar
              korunur.
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmResetOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Vazgeç</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void resetProgress();
                  setConfirmResetOpen(false);
                  setTab("report");
                }}
                style={styles.dangerBtn}
              >
                <Text style={styles.dangerText}>Sıfırla</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  tabShell: {
    width: "100%",
    alignSelf: "center",
    marginTop: Spacing.xs,
  },
  tabBar: {
    flexDirection: "row",
    gap: 6,
    padding: 5,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    borderRadius: Radii.md,
  },
  tabBtnActive: {
    backgroundColor: Colors.purple,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.textOnColor,
  },
  tabDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.orange,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  content: {
    width: "100%",
    alignSelf: "center",
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  licenseList: {
    padding: Spacing.md,
    gap: 10,
  },
  licenseItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  licTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  licMeta: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: "700",
    color: Colors.textSecondary,
  },
  licUrl: {
    marginTop: 2,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    ...Shadows.floating,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: Colors.textPrimary,
  },
  confirmBody: {
    marginTop: 8,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  confirmActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: Spacing.lg,
  },
  cancelBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  dangerBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
    backgroundColor: Colors.heart,
  },
  dangerText: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.textOnColor,
  },
});
