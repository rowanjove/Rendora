export interface RecentProjectItem {
  id: string; // 唯一标识（通常取路径或名称哈希）
  name: string; // 项目名称
  path?: string; // 绝对路径（Tauri 环境下）或虚拟路径
  lastOpenedAt: number; // 时间戳
  fileCount: number; // 文件数
  pageCount: number; // HTML 页面数
  isNativeDirectory: boolean; // 是否是原生本地目录
}

const STORAGE_KEY = 'vfs_recent_projects_history';

const getStorage = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // 忽略异常
  }
  return null;
};

export class ProjectStorage {
  /**
   * 获取最近项目列表，按最后访问时间降序排列
   */
  public static getRecentProjects(): RecentProjectItem[] {
    try {
      const storage = getStorage();
      if (!storage) return [];
      const data = storage.getItem(STORAGE_KEY);
      if (!data) return [];
      const list: RecentProjectItem[] = JSON.parse(data);
      return Array.isArray(list) ? list.sort((a, b) => b.lastOpenedAt - a.lastOpenedAt) : [];
    } catch {
      return [];
    }
  }

  /**
   * 记录或更新一个项目到最近访问列表中
   */
  public static recordProject(project: Omit<RecentProjectItem, 'id' | 'lastOpenedAt'> & { id?: string }): void {
    try {
      const storage = getStorage();
      if (!storage) return;
      const currentList = this.getRecentProjects();
      const id = project.id || project.path || project.name;
      const filtered = currentList.filter((item) => item.id !== id);
      const newItem: RecentProjectItem = {
        id,
        name: project.name,
        path: project.path,
        fileCount: project.fileCount,
        pageCount: project.pageCount,
        isNativeDirectory: project.isNativeDirectory,
        lastOpenedAt: Date.now(),
      };
      const updated = [newItem, ...filtered].slice(0, 20); // 最多保留 20 个项目
      storage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to record recent project', e);
    }
  }

  /**
   * 从最近历史中移除单项
   */
  public static removeProject(id: string): void {
    try {
      const storage = getStorage();
      if (!storage) return;
      const currentList = this.getRecentProjects();
      const updated = currentList.filter((item) => item.id !== id);
      storage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to remove recent project', e);
    }
  }

  /**
   * 清空所有历史项目记录
   */
  public static clearAll(): void {
    try {
      const storage = getStorage();
      if (!storage) return;
      storage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to clear recent projects', e);
    }
  }
}
