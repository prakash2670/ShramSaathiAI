import { useCallback, useState, type ReactNode } from "react";

import { useFocusEffect, useRouter } from "expo-router";

import { useTranslation } from "react-i18next";

import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
    ArrowDownLeft,
    ArrowUpRight,
    Briefcase,
    CalendarDays,
    CheckCircle,
    ChevronRight,
    CircleHelp,
    Clock,
    MapPin,
    Mic,
    Plus,
    UserRound,
    Wallet,
} from "lucide-react-native";

import {
    COLORS,
    formatMoney,
    formatWeekdays,
    getIndiaDate,
    getWorkspaceText,
} from "../constants/workspace";

import {
    getWorkspace,
    type Job,
    type WorkspaceData,
} from "../services/workspace";

// =====================================
// DATA HOOK
// =====================================

function useWorkspace() {
  const [data, setData] = useState<WorkspaceData | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const result = await getWorkspace();

      setData(result);
    } catch (error) {
      console.error(
        "Workspace loading failed:",
        error instanceof Error ? error.message : "Unknown error",
      );

      setData(null);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return {
    data,
    loading,
    error,
    load,
  };
}

function useLabels() {
  const { i18n } = useTranslation();

  return getWorkspaceText(i18n.language);
}

// =====================================
// PAGE COMPONENT
// =====================================

function Page({
  title,
  subtitle,
  children,
  right,
  loading = false,
  refresh,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  right?: ReactNode;
  loading?: boolean;
  refresh?: () => void;
}) {
  return (
    <SafeAreaView edges={["top"]} style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.brand}>SHRAMSAATHI · RULE-BASED DEMO</Text>

          <Text style={styles.pageTitle}>{title}</Text>

          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>

        {right}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          refresh ? (
            <RefreshControl
              refreshing={loading}
              onRefresh={refresh}
              colors={[COLORS.primary]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

// =====================================
// REUSABLE COMPONENTS
// =====================================

function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function PrimaryButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon?: ReactNode;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.primaryButton}
      onPress={onPress}
      accessibilityRole="button"
      activeOpacity={0.8}
    >
      {icon}

      <Text style={styles.buttonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.empty}>
      <Briefcase size={38} color={COLORS.primary} />

      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

function LoadState({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error: boolean;
  retry: () => void;
}) {
  const t = useLabels();

  if (loading) {
    return (
      <View style={styles.empty}>
        <ActivityIndicator size="large" color={COLORS.primary} />

        <Text style={styles.subtitle}>{t.loading}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <Card>
        <Text style={styles.body}>{t.error}</Text>

        <PrimaryButton label={t.retry} onPress={retry} />
      </Card>
    );
  }

  return null;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.subtitle}>{label}</Text>

      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function QuickTile({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.tile}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.iconBox}>{icon}</View>

      <Text style={styles.cardTitle}>{label}</Text>

      <ChevronRight size={18} color={COLORS.muted} />
    </TouchableOpacity>
  );
}

// =====================================
// JOB CARD
// =====================================

function JobCard({ job, completed, present }: { job: Job; completed?: boolean; present?: boolean }) {
  const t = useLabels();
  const { i18n } = useTranslation();

  const today = getIndiaDate();

  const isUpcoming = job.active && !!job.start_date && job.start_date > today;

  const isActive = job.active && (!job.end_date || job.end_date >= today);

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.iconBox}>
          <Briefcase size={23} color={COLORS.primary} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{job.household_name}</Text>

          <Text style={styles.subtitle}>{job.tasks || t.notProvided}</Text>
        </View>
      </View>

      {job.address && (
        <View style={styles.row}>
          <MapPin size={17} color={COLORS.muted} />

          <Text style={styles.body}>{job.address}</Text>
        </View>
      )}

      <View style={styles.row}>
        <Clock size={17} color={COLORS.muted} />

        <Text style={styles.body}>{job.start_time?.slice(0, 5)}</Text>
      </View>

      <View style={styles.divider} />

      <Text style={styles.money}>
        {formatMoney(Number(job.monthly_salary) || 0)}
      </Text>

      <Text style={styles.subtitle}>{t.monthly}</Text>

      <Detail
        label={t.date_of_payment}
        value={String(job.date_of_payment ?? t.notProvided)}
      />

      <Text style={styles.subtitle}>{t.workingDays}</Text>

      <Text style={styles.body}>
        {formatWeekdays(job.work_days ?? [], i18n.language)}
      </Text>

      {completed !== undefined ? (
        <View
          style={[
            styles.status,
            !completed && {
              backgroundColor: "#FFF3D9",
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              !completed && {
                color: COLORS.warning,
              },
            ]}
          >
            {completed ? t.completed : present ? ({ en: 'Present · Work pending', hi: 'उपस्थित · काम बाकी', te: 'హాజరు · పని మిగిలింది' }[i18n.language.split('-')[0]] ?? 'Present · Work pending') : t.pending}
          </Text>
        </View>
      ) : (
        <View style={styles.status}>
          <Text style={styles.statusText}>
            {isUpcoming ? t.future : isActive ? t.active : t.inactive}
          </Text>
        </View>
      )}
    </Card>
  );
}

// =====================================
// HOME SCREEN
// =====================================

export function HomeScreen() {
  const router = useRouter();
  const t = useLabels();

  const { i18n } = useTranslation();

  const { data, loading, error, load } = useWorkspace();

  const date = new Intl.DateTimeFormat(i18n.language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return (
    <Page
      title={data ? `${t.greeting}, ${data.worker.full_name}` : t.greeting}
      subtitle={date}
      loading={loading}
      refresh={load}
      right={
        <TouchableOpacity
          style={styles.iconBox}
          onPress={() => router.push("/profile")}
          accessibilityLabel={t.profile}
          accessibilityRole="button"
        >
          <UserRound size={26} color={COLORS.primary} />
        </TouchableOpacity>
      }
    >
      <LoadState loading={loading} error={error} retry={load} />

      {data && (
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>{t.salary}</Text>

          <Text style={styles.heroAmount}>
            {formatMoney(data.monthlySalary)}
          </Text>

          <View style={styles.heroDivider} />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroNumber}>{data.activeJobs.length}</Text>

              <Text style={styles.heroLabel}>{t.activeJobs}</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.heroNumber}>{data.todayJobs.length}</Text>

              <Text style={styles.heroLabel}>{t.todayJobs}</Text>
            </View>
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>{t.quickActions}</Text>

      <View style={styles.grid}>
        <QuickTile
          label={t.today}
          icon={<CalendarDays size={27} color={COLORS.primary} />}
          onPress={() => router.push("/(tabs)/today")}
        />

        <QuickTile
          label={t.work}
          icon={<Briefcase size={27} color={COLORS.primary} />}
          onPress={() => router.push("/(tabs)/work")}
        />

        <QuickTile
          label={t.hisab}
          icon={<Wallet size={27} color={COLORS.primary} />}
          onPress={() => router.push("/(tabs)/hisab")}
        />

        <QuickTile
          label={t.help}
          icon={<CircleHelp size={27} color={COLORS.primary} />}
          onPress={() => router.push("/profile")}
        />
      </View>

      <TouchableOpacity
        style={styles.voiceBanner}
        onPress={() => router.push("/(tabs)/assistant")}
        accessibilityRole="button"
      >
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={styles.cardTitle}>{t.speak}</Text>

          <Text style={styles.subtitle}>{t.speakHint}</Text>
        </View>

        <View style={styles.micCircle}>
          <Mic size={27} color="#FFFFFF" />
        </View>
      </TouchableOpacity>
    </Page>
  );
}

// =====================================
// TODAY SCREEN
// =====================================

export function TodayScreen() {
  const router = useRouter();
  const t = useLabels();

  const { data, loading, error, load } = useWorkspace();

  const completed =
    data?.todayJobs.filter((job) => data.completedIds.has(job.id)).length ?? 0;

  const total = data?.todayJobs.length ?? 0;

  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <Page
      title={t.todayJobs}
      subtitle={t.schedule}
      loading={loading}
      refresh={load}
    >
      <LoadState loading={loading} error={error} retry={load} />

      {data && (
        <>
          <View style={styles.hero}>
            <CheckCircle size={30} color="#FFFFFF" />

            <Text style={styles.heroAmount}>
              {completed} / {total}
            </Text>

            <Text style={styles.heroLabel}>{t.completed}</Text>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progress}%`,
                  },
                ]}
              />
            </View>
          </View>

          {total === 0 && <EmptyState message={t.noToday} />}

          {data.todayJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              completed={data.completedIds.has(job.id)}
              present={data.logs.some(log => log.job_id === job.id && log.status === 'present')}
            />
          ))}
        </>
      )}

      <PrimaryButton
        label={t.attendance}
        icon={<Mic size={21} color="#FFFFFF" />}
        onPress={() => router.push("/(tabs)/assistant")}
      />

      <Text style={styles.subtitle}>{t.demoNote}</Text>
    </Page>
  );
}

// =====================================
// MY WORK SCREEN
// =====================================

export function WorkScreen() {
  const t = useLabels();
  const router = useRouter();

  const { data, loading, error, load } = useWorkspace();

  return (
    <Page
      title={t.work}
      subtitle={data ? `${data.jobs.length} ${t.work}` : undefined}
      loading={loading}
      refresh={load}
    >
      <PrimaryButton
        label={t.addJob}
        icon={<Plus size={23} color="#FFFFFF" />}
        onPress={() => router.push("/(tabs)/assistant")}
      />

      <LoadState loading={loading} error={error} retry={load} />

      {data && data.jobs.length === 0 && <EmptyState message={t.noJobs} />}

      {data?.jobs.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </Page>
  );
}

// =====================================
// HISAB SCREEN
// =====================================

export function HisabScreen() {
  const t = useLabels();
  const router = useRouter();

  const { data, loading, error, load } = useWorkspace();

  const transactions = data
    ? [
        ...data.advances.map((entry) => ({
          id: entry.id,
          amount: Number(entry.amount),
          date: entry.advance_date,
          label: t.advances,
          isAdvance: true,
        })),

        ...data.extras.map((entry) => ({
          id: entry.id,
          amount: Number(entry.amount),
          date: entry.work_date,
          label: t.extra,
          isAdvance: false,
        })),
      ].sort((a, b) => b.date.localeCompare(a.date))
    : [];

  return (
    <Page
      title={t.hisab}
      subtitle={t.monthSummary}
      loading={loading}
      refresh={load}
    >
      <LoadState loading={loading} error={error} retry={load} />

      {data && (
        <>
          <View style={styles.hero}>
            <Wallet size={30} color="#FFFFFF" />

            <Text style={styles.heroLabel}>{t.balance}</Text>

            <Text style={styles.heroAmount}>
              {formatMoney(data.estimatedBalance)}
            </Text>

            <Text style={styles.heroLabel}>{t.estimate}</Text>
          </View>

          <Card>
            <Detail label={t.salary} value={formatMoney(data.monthlySalary)} />

            <View style={styles.divider} />

            <Detail
              label={t.extra}
              value={`+ ${formatMoney(data.totalExtra)}`}
            />

            <View style={styles.divider} />

            <Detail
              label={t.advances}
              value={`- ${formatMoney(data.totalAdvances)}`}
            />
          </Card>

          <Text style={styles.sectionTitle}>{t.transactions}</Text>

          {transactions.length === 0 && (
            <EmptyState message={t.noTransactions} />
          )}

          {transactions.map((item) => (
            <Card key={`${item.isAdvance}-${item.id}`}>
              <View style={styles.row}>
                <View style={styles.iconBox}>
                  {item.isAdvance ? (
                    <ArrowUpRight color={COLORS.warning} size={23} />
                  ) : (
                    <ArrowDownLeft color={COLORS.primary} size={23} />
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.label}</Text>

                  <Text style={styles.subtitle}>{item.date}</Text>
                </View>

                <Text
                  style={[
                    styles.cardTitle,
                    {
                      color: item.isAdvance ? COLORS.warning : COLORS.primary,
                    },
                  ]}
                >
                  {item.isAdvance ? "-" : "+"}
                  {formatMoney(item.amount)}
                </Text>
              </View>
            </Card>
          ))}
        </>
      )}

      <PrimaryButton
        label={t.recordAdvance}
        icon={<Mic size={21} color="#FFFFFF" />}
        onPress={() => router.push("/(tabs)/assistant")}
      />

      <PrimaryButton
        label={t.recordExtra}
        icon={<Mic size={21} color="#FFFFFF" />}
        onPress={() => router.push("/(tabs)/assistant")}
      />

      <Text style={styles.subtitle}>{t.demoNote}</Text>
    </Page>
  );
}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  brand: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
    letterSpacing: 1.5,
    marginBottom: 8,
  },

  pageTitle: {
    fontSize: 27,
    fontWeight: "800",
    color: COLORS.text,
  },

  subtitle: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 21,
  },

  content: {
    padding: 20,
    paddingBottom: 32,
    gap: 16,
  },

  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },

  heroLabel: {
    color: "#DDEBDD",
    fontSize: 14,
    lineHeight: 22,
  },

  heroAmount: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "800",
  },

  heroNumber: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "700",
  },

  heroDivider: {
    height: 1,
    backgroundColor: "#478463",
    marginVertical: 4,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 4,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },

  tile: {
    width: "48%",
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    minHeight: 142,
    gap: 12,
  },

  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 14,
  },

  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.text,
  },

  body: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 23,
    flexShrink: 1,
  },

  money: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.primary,
  },

  voiceBanner: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: COLORS.lightGreen,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  micCircle: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  primaryButton: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 14,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    flexShrink: 1,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  detail: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },

  detailValue: {
    flexShrink: 1,
    textAlign: "right",
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },

  empty: {
    padding: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
    borderRadius: 20,
    gap: 16,
  },

  emptyText: {
    fontSize: 16,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 24,
  },

  status: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
  },

  statusText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.primary,
  },

  progressTrack: {
    height: 9,
    backgroundColor: "#478463",
    borderRadius: 8,
    overflow: "hidden",
  },

  progressFill: {
    height: 9,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
  },
});
