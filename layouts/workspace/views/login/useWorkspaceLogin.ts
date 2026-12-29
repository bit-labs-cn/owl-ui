import { reactive, ref } from "vue";
import {
  userAPI,
  type LoginCaptchaAnswer,
  type UserTenantOption
} from "../../../../core/api/user";
import { getDeviceId } from "../../../../core/utils/device";
import { message } from "../../../../ui/feedback/message";
import { useLoginAccounts } from "../../../../ui/composables/accounts";
import { useOAuthLogin } from "../../../../ui/composables/oauthLogin";

export function useWorkspaceLogin() {
  const loading = ref(false);
  const mfaTicket = ref("");
  const tenantTicket = ref("");
  const tenantOptions = ref<UserTenantOption[]>([]);
  const selectedTenantId = ref("");
  const savedUsername = "owl-workspace-remember-username";
  const rememberMe = ref(false);
  const captchaVisible = ref(false);
  const captchaType = ref("");
  const ruleForm = reactive({
    username: "",
    password: ""
  });

  const handleLoginStepResult = async (
    res: Awaited<ReturnType<typeof userAPI.login>>
  ) => {
    if (res?.success && res.data?.needCaptcha) {
      captchaType.value = res.data.captchaType ?? "";
      if (!captchaVisible.value) {
        captchaVisible.value = true;
      }
      return false;
    }
    if (res?.success && res.data?.mfaRequired && res.data.mfaTicket) {
      captchaVisible.value = false;
      mfaTicket.value = res.data.mfaTicket;
      ruleForm.password = "";
      return false;
    }
    if (res?.success && res.data?.tenantRequired && res.data.tenantTicket) {
      captchaVisible.value = false;
      mfaTicket.value = "";
      tenantTicket.value = res.data.tenantTicket;
      tenantOptions.value = res.data.tenants ?? [];
      selectedTenantId.value = tenantOptions.value[0]?.code ?? "";
      return false;
    }
    if (res?.success && res.data?.accessToken) {
      captchaVisible.value = false;
      await finishLogin(res.data.accessToken);
      message("登录成功", { type: "success" });
      return true;
    }
    return false;
  };

  const {
    accounts,
    finishLogin,
    addingAccount,
    useAnotherAccount,
    choosingAccount,
    chooseAccount,
    cancelAccount
  } = useLoginAccounts(loading, mfaTicket, tenantTicket, ruleForm);

  const submitLogin = async (captcha?: LoginCaptchaAnswer) => {
    if (tenantTicket.value) {
      if (!selectedTenantId.value) return false;
      const result = await userAPI.selectTenant(
        tenantTicket.value,
        selectedTenantId.value
      );
      return handleLoginStepResult(result);
    }
    if (rememberMe.value)
      localStorage.setItem(savedUsername, ruleForm.username);
    else localStorage.removeItem(savedUsername);

    const res = await userAPI.login({
      username: ruleForm.username,
      password: ruleForm.password,
      deviceId: getDeviceId(),
      captcha
    });
    return handleLoginStepResult(res);
  };

  const resetTenantSelection = () => {
    tenantTicket.value = "";
    tenantOptions.value = [];
    selectedTenantId.value = "";
  };

  const enterTenant = async (tenantId: string) => {
    selectedTenantId.value = tenantId;
    if (loading.value) return;
    loading.value = true;
    try {
      await submitLogin();
    } finally {
      loading.value = false;
    }
  };

  const saved = localStorage.getItem(savedUsername);
  if (saved && !addingAccount) {
    ruleForm.username = saved;
    rememberMe.value = true;
  }

  return {
    ruleForm,
    loading,
    rememberMe,
    accounts,
    choosingAccount,
    chooseAccount,
    cancelAccount,
    addingAccount,
    useAnotherAccount,
    tenantOptions,
    selectedTenantId,
    tenantTicket,
    mfaTicket,
    captchaVisible,
    captchaType,
    ...useOAuthLogin(rememberMe),
    submitLogin,
    resetTenantSelection,
    enterTenant,
    async verifyChallenge(code: string): Promise<void> {
      await handleLoginStepResult(
        await userAPI.verifyMFA(mfaTicket.value, code)
      );
    }
  };
}
