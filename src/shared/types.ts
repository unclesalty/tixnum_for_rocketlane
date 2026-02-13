export interface TixNumConfig {
  isActive: boolean;
  numberFormat: string;
  badgeColor: string;
  isBold: boolean;
  showOnListView: boolean;
  showOnKanbanView: boolean;
  showOnTaskDetail: boolean;
  excludedProjects: string;
  customDomain: string;
  debugMode: boolean;
}

export const DEFAULT_CONFIG: TixNumConfig = {
  isActive: true,
  numberFormat: '%client-%shortid',
  badgeColor: '#5e6c84',
  isBold: true,
  showOnListView: true,
  showOnKanbanView: true,
  showOnTaskDetail: true,
  excludedProjects: '',
  customDomain: '',
  debugMode: false,
};

export const DEFAULT_DOMAIN = 'app.rocketlane.com';

export interface ExtractionResult {
  taskId: number;
  source: 'data-attr' | 'href' | 'network' | 'url';
  confidence: 'high' | 'medium' | 'low';
}

export enum ViewType {
  List = 'list',
  Kanban = 'kanban',
  Detail = 'detail',
  Unknown = 'unknown',
}
