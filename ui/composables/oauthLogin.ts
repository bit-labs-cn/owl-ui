import { ref, onMounted, onBeforeUnmount, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { userAPI, type OAuthProvider } from "../../core/api/user";
import { message } from "../feedback/message";
import { useAccountLogin } from "./accounts";

/** 第三方登录通道只维护授权窗口和回调，不处理账号密码表单。 */
export function useOAuthLogin(rememberMe: Ref<boolean>) {
  const route = useRoute();
  const router = useRouter();
  const { finishLogin } = useAccountLogin();
  const oauthProviders = ref<OAuthProvider[]>([]);
  const oauthLoading = ref(false);
  const oauthState = ref("");
  let oauthPopup: Window | null = null;

  const loadOAuthProviders = async () => {
    try {
      const res = await userAPI.getOAuthProviders();
      oauthProviders.value = (res?.data ?? []).filter(
        item => item?.provider && item?.name
      );
    } catch {
      oauthProviders.value = [];
    }
  };

  const completeOAuthLogin = async (token: string) => {
    oauthLoading.value = true;
    try {
      await finishLogin(token);
      message("登录成功", { type: "success" });
    } catch {
      message("第三方登录失败，请重试", { type: "error" });
    } finally {
      oauthLoading.value = false;
    }
  };

  const onOAuthMessage = (event: MessageEvent) => {
    if (!oauthPopup || event.source !== oauthPopup) return;
    if (event.origin !== window.location.origin) return;
    const data = event.data as
      | {
          source?: string;
          token?: string;
          pendingToken?: string;
          state?: string;
        }
      | undefined;
    if (!data || data.source !== "owl-oauth") return;
    if (!oauthState.value || data.state !== oauthState.value) return;
    oauthState.value = "";
    oauthPopup?.close();
    oauthPopup = null;
    if (typeof data.pendingToken === "string" && data.pendingToken) {
      void router.push({
        path: "/oauth-callback",
        query: {
          pending_token: data.pendingToken,
          ...(rememberMe.value ? { remember: "1" } : {})
        }
      });
      return;
    }
    if (typeof data.token === "string" && data.token) {
      void completeOAuthLogin(data.token);
    }
  };

  const onOAuthLogin = (item: OAuthProvider) => {
    if (oauthLoading.value) return;
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
      byte.toString(16).padStart(2, "0")
    ).join("");
    oauthState.value = state;
    const url = `/oauth2/${encodeURIComponent(item.provider)}/login?state=${encodeURIComponent(state)}`;
    oauthPopup?.close();
    oauthPopup = window.open(url, "owl-oauth-login");
    if (!oauthPopup) {
      oauthState.value = "";
      message("浏览器拦截了登录标签页，请允许弹窗后重试", { type: "warning" });
    }
  };

  onMounted(() => {
    window.addEventListener("message", onOAuthMessage);
    const oauthToken =
      typeof route.query.oauth_token === "string"
        ? route.query.oauth_token.trim()
        : "";
    if (oauthToken) {
      void completeOAuthLogin(oauthToken);
    } else {
      void loadOAuthProviders();
    }
  });

  onBeforeUnmount(() => {
    window.removeEventListener("message", onOAuthMessage);
    oauthPopup?.close();
  });

  return { oauthProviders, oauthLoading, onOAuthLogin };
}
