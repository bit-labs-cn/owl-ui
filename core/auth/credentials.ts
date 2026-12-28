import { getToken, setToken, type DataInfo } from "./token";
import { transport } from "../http/transport";
import { singleFlight } from "./refresh";
import { currentAccountKey } from "../storage/browserAccounts";

const refreshOnce = singleFlight<string>();

export async function validAccessToken(): Promise<string | undefined> {
  const token = getToken();
  if (!token) return;
  if (Number(token.expires) > Date.now()) return token.accessToken;

  const account = currentAccountKey();
  const key = JSON.stringify([account, token.refreshToken, token.accessToken]);
  return refreshOnce(key, async () => {
    if (!token.refreshToken) throw new Error("登录已过期");
    const response = await transport.post<{
      success: boolean;
      data: DataInfo<Date>;
    }>("/refresh-token", { refreshToken: token.refreshToken });
    const next = response.data?.data;
    if (!response.data?.success || !next?.accessToken)
      throw new Error("刷新登录凭证失败");
    if (
      currentAccountKey() !== account ||
      getToken()?.refreshToken !== token.refreshToken ||
      getToken()?.accessToken !== token.accessToken
    ) {
      throw new Error("登录账号已变化");
    }
    setToken(next);
    return next.accessToken;
  });
}
