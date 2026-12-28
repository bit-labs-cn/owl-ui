import { useAccountLogin } from "./accounts";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { message } from "../feedback/message";
import { siteTitle } from "../../core/config/siteBrand";
import {
  userAPI,
  type LoginCaptchaAnswer,
  type UserResult,
  type UserTenantOption,
  type OAuthPendingView
} from "../../core/api/user";

export function useOAuthCallback() {
  const route = useRoute();
  const router = useRouter();

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_RE = /^1[3-9]\d{9}$/;

  const pendingToken = computed(() =>
    typeof route.query.pending_token === "string"
      ? route.query.pending_token.trim()
      : ""
  );
  const rememberMe = computed(() => route.query.remember === "1");
  const brandName = computed(() => siteTitle() || "统一管理平台");

  const loadingPage = ref(true);
  const pageErr = ref("");
  const pending = ref<OAuthPendingView | null>(null);

  const choice = ref<"bind" | "new">("bind");
  const bindMethod = ref<"code" | "password">("code");
  const codeChannel = ref<"email" | "phone">("email");
  const account = ref("");
  const code = ref("");
  const password = ref("");
  const ackNew = ref(false);

  const submitting = ref(false);
  const mfaTicket = ref("");
  const mfaCode = ref("");
  const tenantTicket = ref("");
  const tenants = ref<UserTenantOption[]>([]);
  const tenantCode = ref("");
  const sending = ref(false);
  const countdown = ref(0);
  let timer: ReturnType<typeof setInterval> | null = null;

  const captchaVisible = ref(false);
  const captchaType = ref("slide");
  const captchaDialogRef = ref<{ refresh(): void }>();

  const matchNotice = computed(() => {
    if (!pending.value?.matchedBy) return "";
    if (pending.value.matchedBy === "phone") {
      return `检测到系统内存在相同手机号的账号（${pending.value.matchedHint}），推荐直接验证绑定。`;
    }
    if (pending.value.matchedBy === "email") {
      return `检测到系统内存在相同邮箱的账号（${pending.value.matchedHint}），推荐直接验证绑定。`;
    }
    if (pending.value.matchedBy === "username") {
      return "检测到系统内存在相似用户名的已有账号，如是你本人账号请输入手机号或邮箱验证绑定。";
    }
    return "";
  });

  const { finishLogin: finishAuth } = useAccountLogin();

  const continueLogin = async (res: UserResult, fallback: string) => {
    const data = res?.success && res.data;
    if (data && data.mfaRequired && data.mfaTicket) {
      password.value = "";
      code.value = "";
      mfaTicket.value = data.mfaTicket;
      mfaCode.value = "";
    } else if (data && data.tenantRequired && data.tenantTicket) {
      mfaTicket.value = "";
      mfaCode.value = "";
      tenantTicket.value = data.tenantTicket;
      tenants.value = data.tenants ?? [];
      tenantCode.value = tenants.value[0]?.code ?? "";
    } else if (data && data.accessToken) {
      await finishAuth(data.accessToken);
    } else {
      message(res?.msg || fallback, { type: "error" });
    }
  };

  const onChallenge = async () => {
    if (submitting.value) return;
    submitting.value = true;
    try {
      const res = mfaTicket.value
        ? await userAPI.verifyMFA(mfaTicket.value, mfaCode.value.trim())
        : await userAPI.selectTenant(tenantTicket.value, tenantCode.value);
      await continueLogin(res, "验证失败，请重试");
    } catch (error) {
      message(error instanceof Error ? error.message : "登录失败，请重试", {
        type: "error"
      });
    } finally {
      submitting.value = false;
    }
  };

  const startCountdown = () => {
    countdown.value = 60;
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0 && timer) {
        clearInterval(timer);
        timer = null;
      }
    }, 1000);
  };

  const loadPending = async () => {
    loadingPage.value = true;
    pageErr.value = "";
    pending.value = null;
    if (!pendingToken.value) {
      pageErr.value = "缺少授权会话凭证，请返回重新发起第三方登录。";
      loadingPage.value = false;
      return;
    }
    try {
      const res = await userAPI.getOAuthPending(pendingToken.value);
      if (res?.success && res.data) {
        pending.value = res.data;
        if (
          res.data.matchedBy === "phone" ||
          (!res.data.hasMatchedEmail && res.data.hasMatchedPhone)
        ) {
          codeChannel.value = "phone";
        } else {
          codeChannel.value = "email";
        }
        if (res.data.prefillAccount) {
          account.value = res.data.prefillAccount;
        } else if (codeChannel.value === "email" && res.data.email) {
          account.value = res.data.email;
        } else if (codeChannel.value === "phone" && res.data.phone) {
          account.value = res.data.phone;
        }
        if (res.data.matchedBy === "username") {
          bindMethod.value = "password";
        }
      } else {
        pageErr.value = res?.msg || "授权会话已过期，请返回重新登录。";
      }
    } catch (e: unknown) {
      pageErr.value =
        e instanceof Error ? e.message : "授权会话已过期，请返回重新登录。";
    } finally {
      loadingPage.value = false;
    }
  };

  const loadCaptchaConfig = async () => {
    try {
      const res = await userAPI.getCaptchaConfig();
      if (res?.success && res.data?.type) {
        captchaType.value = res.data.type;
      }
    } catch {
      // 忽略配置拉取失败
    }
  };

  const onSelectChannel = (ch: "email" | "phone") => {
    codeChannel.value = ch;
    if (ch === "email" && pending.value?.email) {
      account.value = pending.value.email;
    } else if (ch === "phone" && pending.value?.phone) {
      account.value = pending.value.phone;
    } else if (ch === "email" && PHONE_RE.test(account.value.trim())) {
      account.value = "";
    } else if (ch === "phone" && EMAIL_RE.test(account.value.trim())) {
      account.value = "";
    }
  };

  const onSendBindCode = () => {
    if (countdown.value > 0 || sending.value) return;
    const v = account.value.trim();
    const ok =
      codeChannel.value === "phone" ? PHONE_RE.test(v) : EMAIL_RE.test(v);
    if (!ok) {
      message(
        codeChannel.value === "phone"
          ? "请先填写有效的手机号码"
          : "请先填写有效的邮箱地址",
        { type: "warning" }
      );
      return;
    }
    captchaVisible.value = true;
  };

  const onCaptchaConfirm = async (answer: LoginCaptchaAnswer) => {
    sending.value = true;
    try {
      const res = await userAPI.sendOAuthBindCode({
        pendingToken: pendingToken.value,
        account: account.value.trim(),
        captcha: answer
      });
      if (res?.success) {
        captchaVisible.value = false;
        message("验证码已发送，请注意查收", { type: "success" });
        startCountdown();
      } else {
        message(res?.msg || "发送验证码失败", { type: "error" });
        await captchaDialogRef.value?.refresh?.();
      }
    } catch (e: unknown) {
      message(e instanceof Error ? e.message : "发送验证码失败", {
        type: "error"
      });
      await captchaDialogRef.value?.refresh?.();
    } finally {
      sending.value = false;
    }
  };

  const onBindSubmit = async () => {
    const acct = account.value.trim();
    if (!acct) {
      message("请输入账号信息", { type: "warning" });
      return;
    }
    if (bindMethod.value === "code") {
      const ok =
        codeChannel.value === "phone"
          ? PHONE_RE.test(acct)
          : EMAIL_RE.test(acct);
      if (!ok) {
        message(
          codeChannel.value === "phone"
            ? "请输入有效的手机号码"
            : "请输入有效的邮箱地址",
          { type: "warning" }
        );
        return;
      }
      if (!/^\d{6}$/.test(code.value.trim())) {
        message("请输入 6 位数字验证码", { type: "warning" });
        return;
      }
    } else if (password.value.length < 6) {
      message("请输入至少 6 位登录密码", { type: "warning" });
      return;
    }

    submitting.value = true;
    try {
      const res = await userAPI.bindOAuthPending({
        pendingToken: pendingToken.value,
        account: acct,
        method: bindMethod.value,
        code: code.value.trim(),
        password: password.value,
        rememberMe: rememberMe.value
      });
      await continueLogin(res, "验证失败，请核对账号或凭证");
    } catch (e: unknown) {
      message(e instanceof Error ? e.message : "绑定失败，请稍后重试", {
        type: "error"
      });
    } finally {
      submitting.value = false;
    }
  };

  const onCreateNew = async () => {
    if (!ackNew.value || submitting.value) return;
    submitting.value = true;
    try {
      const res = await userAPI.createOAuthPending({
        pendingToken: pendingToken.value,
        rememberMe: rememberMe.value
      });
      await continueLogin(res, "创建账号失败");
    } catch (e: unknown) {
      message(e instanceof Error ? e.message : "创建账号失败，请稍后重试", {
        type: "error"
      });
    } finally {
      submitting.value = false;
    }
  };

  onMounted(() => {
    void loadCaptchaConfig();
    void loadPending();
  });

  onBeforeUnmount(() => {
    if (timer) clearInterval(timer);
  });

  return {
    router,
    brandName,
    loadingPage,
    pageErr,
    pending,
    choice,
    bindMethod,
    codeChannel,
    account,
    code,
    password,
    ackNew,
    submitting,
    mfaTicket,
    mfaCode,
    tenantTicket,
    tenants,
    tenantCode,
    sending,
    countdown,
    captchaVisible,
    captchaType,
    captchaDialogRef,
    matchNotice,
    onChallenge,
    onSelectChannel,
    onSendBindCode,
    onCaptchaConfirm,
    onBindSubmit,
    onCreateNew
  };
}
