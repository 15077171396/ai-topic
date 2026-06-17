import axios, { type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { message } from 'antd';
import type { ResultUtils } from '@/types/common';

/** 后端业务错误码枚举（与 com.wxl.backend.enums.GlobalErrorCode 对齐） */
const ErrorCode = {
  SUCCESS: 20000,
  UN_LOGIN: 40100,
  LOGIN_EXPIRED: 40101,
  NO_AUTH: 40301,
  FORBIDDEN: 40300,
  ACCOUNT_LOCKED: 40302,
} as const;

/** localStorage 中存储 token 的 key（与 userStore persist key 协同） */
export const TOKEN_STORAGE_KEY = 'ai_topic_user';

/** 从 localStorage 读取 token 值（satoken） */
function getToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token || null;
  } catch {
    return null;
  }
}

/** 跳转登录页（带 redirect 参数） */
function redirectToLogin() {
  const { pathname, search, hash } = window.location;
  const redirect = encodeURIComponent(pathname + search + hash);
  // 避免重复跳转
  if (!pathname.startsWith('/login')) {
    window.location.href = `/login?redirect=${redirect}`;
  }
}

const request = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// 请求拦截器：注入 satoken header
request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken();
    if (token) {
      config.headers['satoken'] = token;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// 响应拦截器：解包 ResultUtils，处理业务错误码
request.interceptors.response.use(
  (response: AxiosResponse<ResultUtils<unknown>>) => {
    const res = response.data;
    // 非 ResultUtils 结构（如文件流），直接返回
    if (res === null || typeof res !== 'object' || res.success === undefined) {
      return response;
    }
    if (res.success) {
      return res.data as unknown as AxiosResponse;
    }
    // 业务失败
    const { code, message: msg } = res;
    if (code === ErrorCode.UN_LOGIN || code === ErrorCode.LOGIN_EXPIRED || code === ErrorCode.ACCOUNT_LOCKED) {
      message.error(msg || '登录已失效，请重新登录');
      // 清除本地 token
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      redirectToLogin();
      return Promise.reject(new Error(msg || '登录已失效'));
    }
    if (code === ErrorCode.NO_AUTH || code === ErrorCode.FORBIDDEN) {
      message.error(msg || '无权限操作');
      return Promise.reject(new Error(msg || '无权限操作'));
    }
    // 其他业务错误
    message.error(msg || '操作失败');
    return Promise.reject(new Error(msg || '操作失败'));
  },
  (error) => {
    // HTTP 层错误
    const msg = error?.response?.data?.message || error.message || '网络异常，请稍后重试';
    message.error(msg);
    return Promise.reject(new Error(msg));
  },
);

export default request;
