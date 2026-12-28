/** 同一份凭证只发起一次刷新。失败时所有等待者收到同一个错误，下一次可以重试。 */
export function singleFlight<T>() {
  const pending = new Map<string, Promise<T>>();

  return (key: string, refresh: () => Promise<T>) => {
    let request = pending.get(key);
    if (!request) {
      request = Promise.resolve()
        .then(refresh)
        .finally(() => pending.delete(key));
      pending.set(key, request);
    }
    return request;
  };
}
