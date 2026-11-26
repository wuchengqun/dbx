import { normalizeBackendError } from "@/lib/backend/errorUtils";
import { isTauriRuntime } from "@/lib/backend/tauriRuntime";
import type { ConnectionConfig } from "@/types/database";

function passwordErrorDetail(error: unknown): string {
  return normalizeBackendError(error)?.detail ?? (error instanceof Error ? error.message : "");
}

export function isExpiredMysqlPassword(config: ConnectionConfig, error: unknown): boolean {
  return !isTauriRuntime() && config.db_type === "mysql" && passwordErrorDetail(error) === "DBX_MYSQL_PASSWORD_EXPIRED";
}

export async function promptExpiredMysqlPassword(config: ConnectionConfig, ensureCurrent: () => void): Promise<string | undefined> {
  const [{ resetExpiredMysqlPassword }, { useConnectionPasswordPromptStore }] = await Promise.all([
    import("@/lib/backend/http"),
    import("@/stores/connectionPasswordPromptStore"),
  ]);
  ensureCurrent();
  const result = await useConnectionPasswordPromptStore().requestPassword({
    connectionId: config.id,
    connectionName: config.name,
    resetExpiredPassword: async (newPassword) => {
      ensureCurrent();
      await resetExpiredMysqlPassword(config, newPassword);
    },
  });
  return result?.password;
}

export function expiredMysqlPasswordFailure(error: unknown): { reason: string; code?: number } {
  const detail = passwordErrorDetail(error);
  if (detail === "DBX_MYSQL_PASSWORD_NOT_EXPIRED") return { reason: "expiredMysqlPasswordNoLongerExpired" };
  if (detail === "DBX_MYSQL_PASSWORD_RESET_OUTCOME_UNKNOWN") return { reason: "expiredMysqlPasswordUnknown" };
  const code = /^DBX_MYSQL_PASSWORD_RESET_REJECTED \((\d+)\)$/.exec(detail)?.[1];
  if (code === "1819") return { reason: "expiredMysqlPasswordPolicy" };
  if (code) return { reason: "expiredMysqlPasswordRejected", code: Number(code) };
  return { reason: "expiredMysqlPasswordFailed" };
}
