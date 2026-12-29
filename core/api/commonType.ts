/**
 公共类型定义
 定义普通的结果数据
 不分页的数据
 分页结果数据
 ... more
 */

export type Result = {
  sortableFields?: string[];
  success: boolean;
  msg?: string;
  code?: number;
  data?: Array<any>;
};

export type ResultList = {
  success: boolean;
  msg?: string;
  code?: number;
  data?: {
    /** 列表数据 */
    list: Array<any>;
  };
};

export type ResultTable = {
  /** 当前列表可以远程排序的公开字段。 */
  sortableFields?: string[];
  success: boolean;
  msg?: string;
  code?: number;
  data?: {
    /** 列表数据 */
    list: Array<any>;
  };
  /** 总条目数 */
  total?: number;
  /** 每页显示条目个数 */
  pageSize?: number;
  /** 当前页数 */
  currentPage?: number;
};
