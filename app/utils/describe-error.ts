import { isRouteErrorResponse } from "react-router";

import { isApiError, isConnectionError } from "~/server/headscale/api/error-client";

export interface ErrorInfo {
  kind: "connection" | "forbidden" | "not_found" | "headscale" | "unknown";
  title: string;
  description: string;
  details?: string;
}

const BUG = "这很可能是程序缺陷，请附上下方详细信息到 GitHub 反馈。";

export function describeError(error: unknown): ErrorInfo {
  if (isRouteErrorResponse(error)) {
    const { data, status, statusText } = error;
    if (isConnectionError(data)) {
      return {
        kind: "connection",
        title: "无法连接 Headscale",
        description: "请确认 Headscale 正在运行，并且 Headplane 可以连接到它。",
        details: lines(data.requestUrl, data.errorMessage || data.errorCode),
      };
    }

    if (isApiError(data)) {
      const details = lines(
        `${data.statusCode} ${data.requestUrl}`,
        data.data != null ? json(data.data) : data.rawData,
      );

      if (data.statusCode >= 500) {
        return {
          kind: "headscale",
          title: "Headscale 返回错误",
          description: `Headscale 返回了 ${data.statusCode}。请检查它的日志后重试。`,
          details,
        };
      }

      if (data.statusCode === 401 || data.statusCode === 403) {
        return {
          kind: "headscale",
          title: "Headscale 拒绝了请求",
          description: "请检查 Headplane 配置中的 API 密钥是否有效且未过期。",
          details,
        };
      }

      return {
        kind: "headscale",
        title: "Headscale 返回了意外的响应",
        description: "Headplane 可能不支持该版本的 Headscale，也可能是一个程序缺陷。",
        details,
      };
    }

    if (status === 404) {
      return {
        kind: "not_found",
        title: "页面不存在",
        description: "该地址下没有内容。",
      };
    }

    const message = messageOf(data);

    if (status === 403) {
      return {
        kind: "forbidden",
        title: "无权访问",
        description: message ?? "请联系管理员获取访问权限。",
      };
    }

    return {
      kind: "unknown",
      title: "出错了",
      description:
        message ?? `服务器返回了 ${[status, statusText].filter(Boolean).join(" ")}。`,
    };
  }

  if (error instanceof Error) {
    let root = error;
    while (root.cause instanceof Error) {
      root = root.cause;
    }

    const message =
      root instanceof AggregateError
        ? root.errors.map((e) => (e instanceof Error ? e.message : String(e))).join("\n")
        : root.message;

    return {
      kind: "unknown",
      title: "出错了",
      description: BUG,
      details: `${root.name}: ${message}`,
    };
  }

  return { kind: "unknown", title: "出错了", description: BUG, details: json(error) };
}

function messageOf(data: unknown) {
  if (typeof data === "string" && data.length > 0) {
    return data;
  }

  if (typeof data === "object" && data !== null && "message" in data) {
    return typeof data.message === "string" ? data.message : undefined;
  }
}

function lines(...parts: (string | undefined)[]) {
  return parts.filter(Boolean).join("\n\n");
}

function json(value: unknown) {
  return JSON.stringify(value, null, 2);
}
