import Axios, { type AxiosRequestConfig } from "axios";
import { ref, shallowRef } from "vue";
import type {
  PureHttpRequestConfig,
  RequestMethods,
  PureHttpError
} from "./types";
import { currentAccountKey } from "../storage/browserAccounts";
import { validAccessToken } from "../auth/credentials";
import { formatToken, getToken } from "../auth/token";
import { transport } from "./transport";
export { setHttpTimeout } from "./transport";

export const requestsInFlight = ref(0);
export const sessionExpired = ref(0);
export const requestNotice = shallowRef<{
  text: string;
  type: "success" | "error";
}>();
const anonymousEndpoints = [
  "/refresh-token",
  "/login",
  "/users/mfa/verify",
  "/users/tenant/select"
];

class HttpClient {
  async request<T>(
    method: RequestMethods,
    url: string,
    param?: AxiosRequestConfig,
    options?: PureHttpRequestConfig
  ): Promise<T> {
    const config: PureHttpRequestConfig = { method, url, ...param, ...options };
    const anonymous = anonymousEndpoints.some(path => url.endsWith(path));
    requestsInFlight.value++;
    try {
      if (config.beforeRequestCallback) {
        config.beforeRequestCallback(config);
      } else if (!anonymous && !config.headers?.Authorization) {
        const current = getToken();
        const account = currentAccountKey();
        try {
          const token = await validAccessToken();
          if (token)
            config.headers = {
              ...config.headers,
              Authorization: formatToken(token)
            };
        } catch (error) {
          if (
            current &&
            currentAccountKey() === account &&
            current.refreshToken === getToken()?.refreshToken &&
            current.accessToken === getToken()?.accessToken
          )
            sessionExpired.value++;
          throw error;
        }
      }

      const response = await transport.request(config);
      const data = response.data;
      if (config.beforeResponseCallback) {
        config.beforeResponseCallback(response);
        return data;
      }
      if (data?.success === false) {
        if (!config.silentError)
          requestNotice.value = { type: "error", text: data.msg || "操作失败" };
        throw data;
      }
      if (data?.msg && !(config.silentMessage ?? method === "get")) {
        requestNotice.value = { type: "success", text: data.msg };
      }
      return data;
    } catch (error) {
      if (Axios.isAxiosError(error)) {
        const cancelled = Axios.isCancel(error);
        (error as PureHttpError).isCancelRequest = cancelled;
        const status = error.response?.status;
        if (!cancelled && status === 401 && !anonymous) {
          const sent = error.config?.headers?.Authorization;
          const active = getToken()?.accessToken;
          if (!sent || (active && sent === formatToken(active)))
            sessionExpired.value++;
        } else if (!cancelled && !config.silentMessage && !config.silentError) {
          requestNotice.value = {
            type: "error",
            text: error.response?.data?.msg || getDefaultErrorMessage(status)
          };
        }
      }
      throw error;
    } finally {
      requestsInFlight.value--;
    }
  }

  /** 单独抽离的`post`工具函数 */
  public post<T, P>(
    url: string,
    params?: AxiosRequestConfig<P>,
    config?: PureHttpRequestConfig
  ): Promise<T> {
    return this.request<T>("post", url, params, config);
  }

  /** 单独抽离的`get`工具函数 */
  public get<T, P>(
    url: string,
    params?: AxiosRequestConfig<P>,
    config?: PureHttpRequestConfig
  ): Promise<T> {
    return this.request<T>("get", url, params, config);
  }
}

export const http = new HttpClient();

function getDefaultErrorMessage(status?: number): string {
  switch (status) {
    case 400:
      return "请求参数有误";
    case 401:
      return "未登录或登录已过期";
    case 403:
      return "没有操作权限";
    case 404:
      return "请求的资源不存在";
    case 500:
      return "服务器内部错误";
    default:
      return "网络异常，请稍后重试";
  }
}
