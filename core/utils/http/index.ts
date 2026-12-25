import Axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type CustomParamsSerializer
} from "axios";
import type {
  PureHttpError,
  RequestMethods,
  PureHttpResponse,
  PureHttpRequestConfig
} from "./types.d";
import { stringify } from "qs";
import NProgress from "../progress";
import { getToken, formatToken } from "@bit-labs.cn/owl-ui/utils/auth";
import { useUserStoreHook } from "@bit-labs.cn/owl-ui/store/modules/user";
import { message } from "@bit-labs.cn/owl-ui/utils/message";

/** 默认请求超时：60 秒（axios 单位为毫秒） */
const DEFAULT_HTTP_TIMEOUT = 60_000;

function parseHttpTimeout(raw: unknown, fallback = DEFAULT_HTTP_TIMEOUT): number {
  if (raw === undefined || raw === null || raw === "") {
    return fallback;
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) {
    return fallback;
  }
  return n;
}

// 相关配置请参考：www.axios-js.com/zh-cn/docs/#axios-request-config-1
const defaultConfig: AxiosRequestConfig = {
  // 开发环境走当前 Vite 同源，由 proxy 转发到 VITE_BASE_URL，避免浏览器 CORS
  // 生产环境使用打包时注入的 VITE_BASE_URL（通常为 /）
  baseURL: import.meta.env.DEV ? "" : (import.meta.env.VITE_BASE_URL ?? ""),
  // 请求超时：VITE_HTTP_TIMEOUT（毫秒），缺省 60000；单次请求可再传 timeout
  timeout: parseHttpTimeout(import.meta.env.VITE_HTTP_TIMEOUT),
  headers: {
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest"
  },
  // 数组格式参数序列化（https://github.com/axios/axios/issues/5142）
  paramsSerializer: {
    serialize: stringify as unknown as CustomParamsSerializer
  }
};

/** 不需要携带 token 的接口（防止刷新 token 失败时死循环） */
const AUTH_WHITE_LIST = ["/refresh-token", "/login", "/users/mfa/verify", "/users/tenant/select"];

class PureHttp {
  constructor() {
    this.httpInterceptorsRequest();
    this.httpInterceptorsResponse();
  }

  /** `token`过期后，暂存待执行的请求 */
  private static requests = [];

  /** 防止重复刷新`token` */
  private static isRefreshing = false;

  /** 防止并发 401 重复登出 */
  private static isLoggingOut = false;

  /** 登录失效：清理状态并跳转登录页 */
  private static handleUnauthorized(): void {
    if (PureHttp.isLoggingOut) return;
    PureHttp.isLoggingOut = true;
    message("未登录或登录已过期", { type: "warning" });
    useUserStoreHook().logOut();
    window.setTimeout(() => {
      PureHttp.isLoggingOut = false;
    }, 1000);
  }

  /** 初始化配置对象 */
  private static initConfig: PureHttpRequestConfig = {};

  /** 保存当前`Axios`实例对象 */
  private static axiosInstance: AxiosInstance = Axios.create(defaultConfig);

  /** 覆盖默认请求超时（毫秒）。0 表示不超时。 */
  static setTimeout(ms: unknown): void {
    PureHttp.axiosInstance.defaults.timeout = parseHttpTimeout(ms);
  }

  /** 重连原始请求 */
  private static retryOriginalRequest(config: PureHttpRequestConfig) {
    return new Promise(resolve => {
      PureHttp.requests.push((token: string) => {
        config.headers["Authorization"] = formatToken(token);
        resolve(config);
      });
    });
  }

  /** 请求拦截 */
  private httpInterceptorsRequest(): void {
    PureHttp.axiosInstance.interceptors.request.use(
      async (config: PureHttpRequestConfig): Promise<any> => {
        // 开启进度条动画
        NProgress.start();
        // 优先判断post/get等方法是否传入回调，否则执行初始化设置等回调
        if (typeof config.beforeRequestCallback === "function") {
          config.beforeRequestCallback(config);
          return config;
        }
        if (PureHttp.initConfig.beforeRequestCallback) {
          PureHttp.initConfig.beforeRequestCallback(config);
          return config;
        }
        if (config.headers?.Authorization) return config;
        return AUTH_WHITE_LIST.some(url => config.url.endsWith(url))
          ? config
          : new Promise(resolve => {
              const data = getToken();
              if (data) {
                const now = new Date().getTime();
                const expired = parseInt(data.expires) - now <= 0;
                if (expired) {
                  if (!PureHttp.isRefreshing) {
                    PureHttp.isRefreshing = true;
                    // token过期刷新
                    useUserStoreHook()
                      .handRefreshToken({ refreshToken: data.refreshToken })
                      .then(res => {
                        const token = res.data.accessToken;
                        config.headers["Authorization"] = formatToken(token);
                        PureHttp.requests.forEach(cb => cb(token));
                        PureHttp.requests = [];
                      })
                      .catch(() => {
                        PureHttp.requests = [];
                        PureHttp.handleUnauthorized();
                      })
                      .finally(() => {
                        PureHttp.isRefreshing = false;
                      });
                  }
                  resolve(PureHttp.retryOriginalRequest(config));
                } else {
                  config.headers["Authorization"] = formatToken(
                    data.accessToken
                  );
                  resolve(config);
                }
              } else {
                resolve(config);
              }
            });
      },
      error => {
        return Promise.reject(error);
      }
    );
  }

  /** 响应拦截 */
  private httpInterceptorsResponse(): void {
    const instance = PureHttp.axiosInstance;
    instance.interceptors.response.use(
      (response: PureHttpResponse) => {
        const $config = response.config;
        // 关闭进度条动画
        NProgress.done();
        // 优先判断post/get等方法是否传入回调，否则执行初始化设置等回调
        if (typeof $config.beforeResponseCallback === "function") {
          $config.beforeResponseCallback(response);
          return response.data;
        }
        if (PureHttp.initConfig.beforeResponseCallback) {
          PureHttp.initConfig.beforeResponseCallback(response);
          return response.data;
        }

        const data = response.data as any;
        const reqConfig = $config as PureHttpRequestConfig;
        const isGet = (reqConfig.method ?? "").toLowerCase() === "get";
        const silentMessage = reqConfig.silentMessage ?? isGet;
        const silentError = reqConfig.silentError;
        if (data && data.success === false) {
          if (!silentError) {
            message(data.msg || "操作失败", { type: "error" });
          }
          return Promise.reject(data);
        }
        // 查询（GET）与显式 silentMessage 均不展示成功提示，失败仍由上方分支弹出
        if (data?.msg && data.success !== false && !silentMessage) {
          message(data.msg, { type: "success" });
        }

        return response.data;
      },
      (error: PureHttpError) => {
        const $error = error;
        $error.isCancelRequest = Axios.isCancel($error);
        // 关闭进度条动画
        NProgress.done();
        // 所有的响应异常 区分来源为取消请求/非取消请求
        const silentMessage = ($error.config as PureHttpRequestConfig)?.silentMessage;
        const silentError = ($error.config as PureHttpRequestConfig)?.silentError;
        const status = $error.response?.status;
        const requestUrl = $error.config?.url ?? "";
        const isAuthRequest = AUTH_WHITE_LIST.some(url =>
          requestUrl.endsWith(url)
        );

        if (status === 401 && !isAuthRequest && !$error.isCancelRequest) {
          // 旧账号的迟到响应或候选账号的失败请求不能退出当前账号。
          const auth = $error.config?.headers?.Authorization;
          const active = getToken()?.accessToken;
          if (!auth || (active && auth === formatToken(active))) {
            PureHttp.handleUnauthorized();
          }
        } else if (!$error.isCancelRequest && !silentMessage && !silentError) {
          const data = $error.response?.data as any;
          message(data?.msg || getDefaultErrorMessage(status), {
            type: "error"
          });
        }
        return Promise.reject($error);
      }
    );
  }

  /** 通用请求工具函数 */
  public request<T>(
    method: RequestMethods,
    url: string,
    param?: AxiosRequestConfig,
    axiosConfig?: PureHttpRequestConfig
  ): Promise<T> {
    const config = {
      method,
      url,
      ...param,
      ...axiosConfig
    } as PureHttpRequestConfig;

    // 单独处理自定义请求/响应回调
    return new Promise((resolve, reject) => {
      PureHttp.axiosInstance
        .request(config)
        .then((response: undefined) => {
          resolve(response);
        })
        .catch(error => {
          reject(error);
        });
    });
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

export const http = new PureHttp();

/** 运行时覆盖默认超时（毫秒）。0 表示不超时。 */
export function setHttpTimeout(ms: unknown): void {
  PureHttp.setTimeout(ms);
}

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
