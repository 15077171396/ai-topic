/** 后端统一响应封装（com.wxl.backend.utils.ResultUtils） */
export interface ResultUtils<T> {
  success: boolean;
  code: number;
  message: string;
  data: T;
}

/** MyBatis Plus 分页结果（com.baomidou.mybatisplus.core.metadata.IPage） */
export interface IPage<T> {
  records: T[];
  total: number;
  size: number;
  current: number;
  pages: number;
}
