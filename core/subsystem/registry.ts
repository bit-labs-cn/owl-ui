import type { App } from "vue";
import type { SubsystemDefinition } from "./types";
import { ModuleLoader } from "./loader.ts";

export class SubsystemRegistry {
  private modules: SubsystemDefinition[] = [];
  private loaders = new ModuleLoader();
  private views: Record<string, () => Promise<any>> = {};
  private app: App;
  private mergeLocale?: (
    locale: string,
    messages: Record<string, unknown>
  ) => void;

  register(definitions: SubsystemDefinition[]) {
    const names = new Set<string>();
    const owners = new Map<string, string>();
    const claim = (key: string, name: string) => {
      if (owners.has(key))
        throw new Error(
          "模块冲突 " + key + " (" + owners.get(key) + ", " + name + ")"
        );
      owners.set(key, name);
    };
    const views: typeof this.views = {};
    for (const sub of definitions) {
      if (!sub.name || names.has(sub.name))
        throw new Error("重复或空的子系统名 " + sub.name);
      names.add(sub.name);
      for (const extension of sub.extensions ?? [])
        claim("extension:" + extension.key, sub.name);
      const prefix = sub.viewModulesPathPrefix ?? "/" + sub.name;
      for (const [file, load] of Object.entries(sub.viewModules ?? {})) {
        const key = file.replace(/^\.\/views/, prefix);
        claim("view:" + key, sub.name);
        views[key] = this.wrap(sub, load);
      }
    }
    const prepare = (
      routes: RouteConfigsTable[],
      sub: SubsystemDefinition
    ): RouteConfigsTable[] =>
      routes.map(route => {
        if (route.name) claim("route:" + String(route.name), sub.name);
        if (route.path && route.path !== "/")
          claim("path:" + route.path, sub.name);
        const copy = { ...route };
        if (route.children?.length)
          copy.children = prepare(route.children, sub);
        else if (typeof route.component === "function") {
          copy.component = this.wrap(
            sub,
            route.component as () => Promise<any>
          );
        }
        return copy;
      });
    this.modules = definitions.map(sub => ({
      ...sub,
      routes: prepare(sub.routes ?? [], sub)
    }));
    this.views = views;
    this.loaders = new ModuleLoader();
  }

  prepare(
    app: App,
    mergeLocale?: (locale: string, messages: Record<string, unknown>) => void
  ) {
    this.app = app;
    this.mergeLocale = mergeLocale;
    for (const module of this.modules) {
      for (const [locale, messages] of Object.entries(module.locales ?? {})) {
        mergeLocale?.(locale, messages);
      }
    }
  }

  private wrap(sub: SubsystemDefinition, view: () => Promise<any>) {
    return async () => {
      if (sub.load) {
        await this.loaders.load(sub.name, async () => {
          const runtime = await sub.load();
          await runtime.install?.(this.app);
          for (const [locale, messages] of Object.entries(
            runtime.locales ?? {}
          )) {
            this.mergeLocale?.(locale, messages);
          }
        });
      }
      return view();
    };
  }

  isPublicRoute(path: string, name: unknown): boolean {
    return this.routes().some(
      route =>
        route.path === path &&
        route.name === name &&
        route.meta?.anonymous === true &&
        route.meta.noLayout === true
    );
  }

  list() {
    return this.modules;
  }
  routes() {
    return this.modules.flatMap(module => module.routes ?? []);
  }
  viewModules() {
    return this.views;
  }
  contributions() {
    return this.modules.flatMap(module => module.menuContributions ?? []);
  }
}

export const subsystemRegistry = new SubsystemRegistry();
