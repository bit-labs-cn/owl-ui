import {
  computed,
  onBeforeUnmount,
  ref,
  inject,
  type InjectionKey,
  type Ref
} from "vue";
import { useRoute, useRouter } from "vue-router";
import { useUserStoreHook } from "../../core/auth/session";
import { subAppPortal } from "../../core/router/subAppPortal";
import { tabAccountsEnabled } from "../../core/storage/accountStorage";
import {
  currentAccountKey,
  forgetAccount,
  listAccounts,
  onAccountChange,
  readAccount,
  type AccountSummary
} from "../../core/storage/browserAccounts";
import { message } from "../feedback/message";

export const loginDestination: InjectionKey<() => Promise<string>> = Symbol(
  "owl.loginDestination"
);

export function useAccountList() {
  const accounts = ref<AccountSummary[]>([]);
  const current = ref("");
  function refresh() {
    if (!tabAccountsEnabled()) return;
    current.value = currentAccountKey();
    accounts.value = listAccounts();
  }
  refresh();
  if (tabAccountsEnabled()) onBeforeUnmount(onAccountChange(refresh));
  return { accounts, current, refresh };
}

// 密码、第三方回调、登录页选账号和顶栏切换都走同一条登录成功路径。
export function useAccountLogin() {
  const destination = inject(loginDestination)!;
  const router = useRouter();
  async function finishLogin(accessToken: string, key?: string) {
    await useUserStoreHook().loginByToken(accessToken, key);
    if (subAppPortal.isEnabled()) {
      subAppPortal.clear();
      await router.replace(subAppPortal.home());
    } else {
      await router.replace(await destination());
    }
  }

  async function activateAccount(account: AccountSummary) {
    const saved = readAccount(account.key);
    if (saved) {
      try {
        await finishLogin(saved.accessToken, account.key);
        return true;
      } catch (error: any) {
        if (error?.response?.status !== 401) {
          message("暂时无法加载账号，请稍后重试", { type: "error" });
          return false;
        }
        if (readAccount(account.key)?.accessToken === saved.accessToken) {
          forgetAccount(account.key);
        }
      }
    }
    message("该账号登录已过期，请重新登录", { type: "warning" });
    return false;
  }
  return { finishLogin, activateAccount };
}

export function useLoginAccounts(
  loading: Ref<boolean>,
  mfaTicket: Ref<string>,
  tenantTicket: Ref<string>,
  form: { username: string }
) {
  const route = useRoute();
  const router = useRouter();
  const { finishLogin, activateAccount } = useAccountLogin();
  const { accounts, refresh } = useAccountList();
  const addingAccount = tabAccountsEnabled() && route.query.account === "add";
  const useAnotherAccount = ref(addingAccount);
  const choosingAccount = computed(
    () =>
      accounts.value.length > 0 &&
      !useAnotherAccount.value &&
      !mfaTicket.value &&
      !tenantTicket.value
  );

  async function chooseAccount(account: AccountSummary) {
    if (loading.value) return;
    loading.value = true;
    try {
      if (!(await activateAccount(account)) && !readAccount(account.key)) {
        refresh();
        useAnotherAccount.value = true;
        form.username = account.username;
      }
    } finally {
      loading.value = false;
    }
  }

  function cancelAccount() {
    if (addingAccount) router.back();
    else useAnotherAccount.value = false;
  }

  return {
    accounts,
    addingAccount,
    useAnotherAccount,
    finishLogin,
    choosingAccount,
    chooseAccount,
    cancelAccount
  };
}
