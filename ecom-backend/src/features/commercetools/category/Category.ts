export interface Category {
  id: string;
  version: number;
  versionModifiedAt?: string;
  lastMessageSequenceNumber?: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy?: Record<string, any>;
  createdBy?: Record<string, any>;
  key?: string;
  name: Record<string, string>;
  slug: Record<string, string>;
  description?: Record<string, string>;
  ancestors?: Array<{ typeId: string; id: string }>;
  parent?: { typeId: string; id: string };
  orderHint?: string;
  custom?: {
    type: { typeId: string; id: string };
    fields: Record<string, any>;
  };
  assets?: any[];
}

export interface CategoryResponse {
  limit: number;
  offset: number;
  count: number;
  total: number;
  results: Category[];
}
