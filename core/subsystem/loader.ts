/** 模块安装完成后复用同一个结果。失败只清除当前任务。 */
export class ModuleLoader {
  private readonly tasks = new Map<string, Promise<void>>();

  load(name: string, install: () => Promise<void>): Promise<void> {
    const task = this.tasks.get(name);
    if (task) return task;

    const next = Promise.resolve()
      .then(install)
      .catch(error => {
        this.tasks.delete(name);
        throw error;
      });
    this.tasks.set(name, next);
    return next;
  }
}
