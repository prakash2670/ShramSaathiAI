import { useTranslation } from "react-i18next";
import { words } from "../services/agent";
import type { LanguageCode } from "../constants/languages";
import { useMemo } from "react";

import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { AlertTriangle, Check, Mic, ShieldCheck, X } from "lucide-react-native";

import type { ApprovalDecision, ApprovalRequest } from "../types/approval";

interface ApprovalCardProps {
  approval: ApprovalRequest;
  busy?: boolean;
  canApprove?: boolean;
  reviewText?: string;
  onDecision: (approval: ApprovalRequest, decision: ApprovalDecision) => void;
}

interface ApprovalField {
  fieldId: string;
  fieldValue: unknown;
}

const FIELD_LABELS: Record<string, string> = {
  household_name: "Household",
  address: "Address",
  tasks: "Tasks",
  start_time: "Start time",
  start_date: "Start date",
  end_date: "End date",
  monthly_salary: "Monthly salary",
  date_of_payment: "date_of_payment",
  work_days: "Working days",
  amount: "Amount",
  advance_date: "Advance date",
  work_date: "Work date",
  status: "Status",
  completed: "Completed",
  completed_at: "Completion time",
  notes: "Notes",
  description: "Description",
  job_id: "Job ID",
  active: "Active",
};

const HIDDEN_FIELDS = ["worker_id", "auth_user_id", "id", "created_at"];

function formatLabel(fieldId: string): string {
  return (
    FIELD_LABELS[fieldId] ??
    fieldId
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

function formatValue(fieldId: string, value: unknown): string {
  if (
    value === null ||
    value === undefined ||
    value === "null" ||
    value === ""
  ) {
    return fieldId === "end_date" ? "Ongoing" : "Not provided";
  }

  if (fieldId === "monthly_salary" || fieldId === "amount") {
    const amount = Number(value);

    if (Number.isFinite(amount)) {
      return `₹${amount.toLocaleString("en-IN")}`;
    }
  }

  if (value === true || value === "true") {
    return "Yes";
  }

  if (value === false || value === "false") {
    return "No";
  }

  if (Array.isArray(value)) {
    return value.join(", ");
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      if (Array.isArray(parsed)) {
        return parsed.join(", ");
      }
    } catch {
      // Normal string value
    }

    return value;
  }

  return String(value);
}

export default function ApprovalCard({
  approval,
  busy = false,
  canApprove = false,
  reviewText,
  onDecision,
}: ApprovalCardProps) {
  const { i18n } = useTranslation();
  const language = (i18n.language.split("-")[0] || "en") as LanguageCode;
  const parsed = useMemo(() => {
    try {
      const args = JSON.parse(approval.arguments);

      const fields = Object.entries(args).map(([fieldId,fieldValue]) => ({fieldId,fieldValue}));
      if (
        !Array.isArray(fields) ||
        fields.length === 0 ||
        !fields.every(
          (field: ApprovalField) => field && typeof field.fieldId === "string",
        )
      ) {
        return {
          valid: false,
          fields: [] as ApprovalField[],
        };
      }

      const visibleFields = fields.filter(
        (field: ApprovalField) => !HIDDEN_FIELDS.includes(field.fieldId),
      );

      return {
        valid: visibleFields.length > 0,
        fields: visibleFields as ApprovalField[],
      };
    } catch {
      return {
        valid: false,
        fields: [] as ApprovalField[],
      };
    }
  }, [approval.arguments]);

  const title = (approval.display_name ?? approval.name).replace(/_/g, " ");

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <ShieldCheck size={26} color="#14603C" />
        </View>

        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>

          <Text style={styles.subtitle}>{words(language,"Approval required","मंजूरी आवश्यक","ఆమోదం అవసరం")}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      {reviewText ? (
        <View style={styles.voiceHint}>
          <ShieldCheck size={20} color="#14603C" />

          <Text style={styles.voiceHintText}>{reviewText}</Text>
        </View>
      ) : null}

      {/* Operation details */}
      {parsed.valid ? (
        <View style={styles.details}>
          {parsed.fields.map((field, index) => (
            <View key={`${field.fieldId}-${index}`} style={styles.detailRow}>
              <Text style={styles.label}>{formatLabel(field.fieldId)}</Text>

              <Text style={styles.value}>
                {formatValue(field.fieldId, field.fieldValue)}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.warning}>
          <AlertTriangle size={20} color="#B45309" />

          <Text style={styles.warningText}>
            Unable to display the operation details. Reject this request.
          </Text>
        </View>
      )}

      <View style={styles.divider} />

      {/* Voice approval hint */}
      <View style={styles.voiceHint}>
        <Mic size={18} color="#14603C" />

        <Text style={styles.voiceHintText}>
          {words(language,"Review the details before confirming.","मंजूरी से पहले विवरण देखें।","ఆమోదించే ముందు వివరాలు చూడండి.")}
        </Text>
      </View>
      {/* Decision buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.rejectButton, busy && styles.disabled]}
          disabled={busy}
          onPress={() => onDecision(approval, "reject")}
        >
          <X size={19} color="#B42318" />

          <Text style={styles.rejectText}>{words(language,"Reject","रद्द करें","రద్దు చేయండి")}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.approveButton,
            (busy || !parsed.valid || !canApprove) && styles.disabled,
          ]}
          disabled={busy || !parsed.valid || !canApprove}
          onPress={() => {
            if (!busy && parsed.valid && canApprove) {
              onDecision(approval, "approve");
            }
          }}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Check size={19} color="#FFFFFF" />
          )}

          <Text style={styles.approveText}>{words(language,"Approve","मंजूर करें","ఆమోదించండి")}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#CADCCB",
    padding: 16,
    marginVertical: 10,
    width: "100%",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#E1EDE1",
    justifyContent: "center",
    alignItems: "center",
  },

  headerText: {
    flex: 1,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#14603C",
  },

  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#8A6100",
    fontWeight: "500",
  },

  divider: {
    height: 1,
    backgroundColor: "#E5EAE5",
    marginVertical: 16,
  },

  details: {
    gap: 14,
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 14,
  },

  label: {
    flex: 1,
    fontSize: 13,
    color: "#647067",
  },

  value: {
    flex: 1.4,
    fontSize: 14,
    fontWeight: "600",
    color: "#203B2C",
    textAlign: "right",
  },

  warning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    backgroundColor: "#FFF7E6",
    borderRadius: 12,
  },

  warningText: {
    flex: 1,
    fontSize: 13,
    color: "#92400E",
    lineHeight: 19,
  },

  voiceHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0F6EF",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },

  voiceHintText: {
    flex: 1,
    fontSize: 13,
    color: "#14603C",
    lineHeight: 19,
  },

  actions: {
    flexDirection: "row",
    gap: 12,
  },

  rejectButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#B42318",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },

  approveButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: "#14603C",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },

  rejectText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#B42318",
  },

  approveText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  disabled: {
    opacity: 0.5,
  },
});
