export interface TixNumConfig {
  isActive: boolean;
  numberFormat: string;
  badgeColor: string;
  isBold: boolean;
  showOnListView: boolean;
  showOnKanbanView: boolean;
  showOnTaskDetail: boolean;
  excludedProjects: string;
  debugMode: boolean;
}

export const DEFAULT_CONFIG: TixNumConfig = {
  isActive: true,
  numberFormat: '[%id]',
  badgeColor: '#5e6c84',
  isBold: true,
  showOnListView: true,
  showOnKanbanView: true,
  showOnTaskDetail: true,
  excludedProjects: '',
  debugMode: false,
};

export interface ExtractionResult {
  taskId: number;
  source: 'data-attr' | 'href' | 'react-fiber' | 'network' | 'url';
  confidence: 'high' | 'medium' | 'low';
}

export enum ViewType {
  List = 'list',
  Kanban = 'kanban',
  Detail = 'detail',
  Unknown = 'unknown',
}
