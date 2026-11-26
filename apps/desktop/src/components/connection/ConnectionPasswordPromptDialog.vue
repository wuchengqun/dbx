<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { KeyRound } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PasswordInput from "@/components/ui/PasswordInput.vue";
import { expiredMysqlPasswordFailure } from "@/lib/connection/mysqlExpiredPassword";
import { useConnectionPasswordPromptStore } from "@/stores/connectionPasswordPromptStore";

const { t } = useI18n();
const promptStore = useConnectionPasswordPromptStore();

const password = ref("");
const confirmation = ref("");
const errorMessage = ref("");
const expired = computed(() => !!promptStore.pending?.resetExpiredPassword);
const rememberPassword = ref(false);
const resolving = ref(false);
const open = computed({
  get: () => !!promptStore.pending,
  set: (value: boolean) => {
    if (!value && promptStore.pending && !resolving.value) promptStore.cancel();
  },
});

// Reset the input for each new prompt (including the next one in the queue).
watch(
  () => promptStore.pending,
  () => {
    password.value = "";
    confirmation.value = "";
    errorMessage.value = "";
    rememberPassword.value = false;
    resolving.value = false;
  },
);

async function submit() {
  if (resolving.value) return;
  const reset = promptStore.pending?.resetExpiredPassword;
  const newPassword = password.value;
  if (reset && (!newPassword || newPassword !== confirmation.value)) {
    errorMessage.value = t("connection.expiredMysqlPasswordMismatch");
    return;
  }
  resolving.value = true;
  errorMessage.value = "";
  if (reset) {
    try {
      await reset(newPassword);
    } catch (error) {
      const { reason, code } = expiredMysqlPasswordFailure(error);
      errorMessage.value = t(`connection.${reason}`, { code });
      resolving.value = false;
      return;
    }
  }
  promptStore.submit(newPassword, rememberPassword.value);
}

function cancel() {
  if (resolving.value) return;
  promptStore.cancel();
}
</script>

<template>
  <Dialog v-model:open="open" @escape-key-down.prevent @interact-outside.prevent>
    <DialogContent class="sm:max-w-[420px]" :show-close-button="false">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <KeyRound class="h-5 w-5" />
          {{ t(expired ? "connection.expiredMysqlPasswordTitle" : "connection.promptPasswordTitle") }}
        </DialogTitle>
        <DialogDescription class="text-muted-foreground">
          {{ t(expired ? "connection.expiredMysqlPasswordMessage" : "connection.promptPasswordMessage", { connection: promptStore.pending?.connectionName ?? "" }) }}
        </DialogDescription>
      </DialogHeader>

      <div class="py-1">
        <PasswordInput v-model="password" autofocus :autocomplete="expired ? 'new-password' : 'current-password'" :aria-label="t(expired ? 'connection.expiredMysqlPasswordNew' : 'connection.promptPasswordPlaceholder')" :placeholder="t(expired ? 'connection.expiredMysqlPasswordNew' : 'connection.promptPasswordPlaceholder')" :disabled="resolving" @keydown.enter.prevent="submit" />
        <PasswordInput v-if="expired" v-model="confirmation" class="mt-3" autocomplete="new-password" :aria-label="t('connection.expiredMysqlPasswordConfirm')" :placeholder="t('connection.expiredMysqlPasswordConfirm')" :disabled="resolving" @keydown.enter.prevent="submit" />
        <p v-if="errorMessage" role="alert" class="mt-3 text-sm text-destructive">{{ errorMessage }}</p>
        <label v-if="!expired" class="mt-3 flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <input v-model="rememberPassword" type="checkbox" class="h-4 w-4 rounded border-border accent-primary" :disabled="resolving" />
          <span>{{ t("connection.promptRememberPassword") }}</span>
        </label>
      </div>

      <DialogFooter>
        <Button variant="outline" :disabled="resolving" @click="cancel">
          {{ t("connection.promptPasswordCancel") }}
        </Button>
        <Button :disabled="resolving" @click="submit">
          {{ t(expired ? "connection.expiredMysqlPasswordSubmit" : "connection.promptPasswordSubmit") }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
