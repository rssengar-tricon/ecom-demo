import type { Project } from "./model";

export interface ProjectRepository {
  getProject(req?: any): Promise<Project>;
  getProjectQr(categoryId?: string): Promise<void>;
  removeQrCodeByLabel(label: string): Promise<void>;
}
